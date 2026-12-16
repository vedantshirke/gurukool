/**
 * In-process Postgres (PGlite) shaped like a Supabase database, for schema / RLS tests without Docker (spec 100):
 * roles anon / authenticated / service_role, an `auth` schema with `users` (incl. phone), `identities` and `uid()`,
 * then every migration and the seed. The real stack runs in CI (supabase job); this is the fast local loop.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PGlite, type Transaction } from '@electric-sql/pglite';

const ROOT = join(__dirname, '..');

const AUTH_STUB = `
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create schema auth;
create table auth.users (
  instance_id uuid,
  id uuid primary key default gen_random_uuid(),
  aud text, role text,
  phone text unique,
  phone_confirmed_at timestamptz,
  raw_app_meta_data jsonb, raw_user_meta_data jsonb,
  is_anonymous boolean not null default false,
  confirmation_token text, recovery_token text, email_change text, email_change_token_new text,
  email_change_token_current text, phone_change text, phone_change_token text, reauthentication_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table auth.identities (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null, user_id uuid not null references auth.users (id) on delete cascade,
  identity_data jsonb not null, provider text not null,
  last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create function auth.role() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.role', true), '')
$$;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
-- Like Supabase: every new table, function and sequence in public is granted to anon, authenticated and
-- service_role. RLS policies and explicit revokes are what actually limit users — test against that.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

export type Db = PGlite;
export type Tx = Transaction;

export async function createDb({ seed = true } = {}): Promise<Db> {
  // Dates and timestamps as text, like PostgREST gives the app.
  const asText = (v: string) => v;
  const db = new PGlite({ parsers: { 1082: asText, 1114: asText, 1184: asText } });
  await db.exec(AUTH_STUB);
  const dir = join(ROOT, 'migrations');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(dir, f), 'utf8'));
  }
  if (seed) await db.exec(readFileSync(join(ROOT, 'seed.sql'), 'utf8'));
  return db;
}

let phoneSeq = 0;
/** Creates a phone auth user (as GoTrue would after a verified code) and returns its id and phone (`+91…`). */
export async function newUser(db: Db): Promise<{ id: string; phone: string }> {
  phoneSeq += 1;
  const phone = `91900000${String(1000 + phoneSeq).slice(-4)}`;
  const r = await db.query<{ id: string }>('insert into auth.users (phone, phone_confirmed_at) values ($1, now()) returning id', [phone]);
  return { id: r.rows[0]!.id, phone: `+${phone}` };
}

/** A user with a tutor row (as after G04), committed. Returns ids. */
export async function newTutor(db: Db, name = 'Asha'): Promise<{ userId: string; tutorId: string; phone: string }> {
  const u = await newUser(db);
  const tutorId = await as(db, u.id, async (tx) =>
    (await tx.query<{ id: string }>(`insert into tutors (name, class_name, locale) values ($1, $2, 'en') returning id`, [name, `${name}'s Classes`])).rows[0]!.id,
    { commit: true });
  return { userId: u.id, tutorId, phone: u.phone };
}

/** Runs `fn` as an authenticated user (RLS applies), rolled back afterwards unless `commit`. */
export async function as<T>(db: Db, userId: string, fn: (tx: Tx) => Promise<T>, { commit = false } = {}): Promise<T> {
  return run(db, 'authenticated', userId, fn, commit);
}

/** Runs `fn` as the anon role (no user). */
export async function asAnon<T>(db: Db, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return run(db, 'anon', null, fn, false);
}

/** Runs `fn` as the service role (Edge Functions, cron), committed unless `commit: false`. */
export async function asService<T>(db: Db, fn: (tx: Tx) => Promise<T>, { commit = true } = {}): Promise<T> {
  return run(db, 'service_role', null, fn, commit);
}

/** A batch and an active student for a tutor (committed). */
export async function newStudent(db: Db, userId: string, opts: { fee?: number; dueDay?: number; joinedOn?: string; active?: boolean } = {}): Promise<{ batchId: string; studentId: string }> {
  return as(db, userId, async (tx) => {
    const existing = await tx.query<{ id: string }>('select id from batches limit 1');
    const batchId = existing.rows[0]?.id ?? (await tx.query<{ id: string }>(`insert into batches (name, days, starts_at, ends_at, monthly_fee, due_day) values ('M', array['mon'], '17:00', '18:00', 120000, 5) returning id`)).rows[0]!.id;
    const studentId = (await tx.query<{ id: string }>(
      `insert into students (batch_id, name, parent_name, parent_phone, monthly_fee, due_day, joined_on, active) values ($1, 'R', 'P', '+919850012345', $2, $3, $4, $5) returning id`,
      [batchId, opts.fee ?? 120000, opts.dueDay ?? 5, opts.joinedOn ?? '2026-09-01', opts.active ?? true],
    )).rows[0]!.id;
    return { batchId, studentId };
  }, { commit: true });
}

class Rollback extends Error {}

/** Each query runs in its own savepoint, so an expected failure doesn't abort the rest of the test's transaction. */
function withSavepoints(tx: Tx): Tx {
  let n = 0;
  const query = (async (sql: string, params?: unknown[]) => {
    const sp = `q${++n}`;
    await tx.exec(`savepoint ${sp}`);
    try {
      const r = await tx.query(sql, params);
      await tx.exec(`release savepoint ${sp}`);
      return r;
    } catch (e) {
      await tx.exec(`rollback to savepoint ${sp}`);
      throw e;
    }
  }) as Tx['query'];
  return new Proxy(tx, { get: (t, k) => (k === 'query' ? query : Reflect.get(t, k)) });
}

async function run<T>(db: Db, role: string, userId: string | null, fn: (tx: Tx) => Promise<T>, commit: boolean): Promise<T> {
  let out!: T;
  try {
    await db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', $2, true)`, [userId ?? '', role]);
      out = await fn(withSavepoints(tx));
      if (!commit) throw new Rollback();
    });
  } catch (e) {
    if (!(e instanceof Rollback)) throw e;
  }
  return out;
}

export const count = async (q: Db | Tx, sql: string, params: unknown[] = []) =>
  Number((await q.query<{ n: number | string }>(`select count(*)::int as n from (${sql}) x`, params)).rows[0]!.n);

/**
 * A statement that must have no effect: it raises (RLS, a revoked privilege, a foreign key or check) or silently
 * affects / returns no rows.
 */
export async function denied(fn: () => Promise<{ rows: unknown[]; affectedRows?: number }>, also: RegExp = /$^/): Promise<void> {
  let r: { rows: unknown[]; affectedRows?: number };
  try {
    r = await fn();
  } catch (e) {
    if (!/row-level security|permission denied/.test(String(e)) && !also.test(String(e))) throw e;
    return;
  }
  if ((r.affectedRows ?? 0) !== 0 || r.rows.length !== 0) throw new Error(`expected no effect, got ${r.affectedRows} rows affected / ${r.rows.length} returned`);
}

/** Expects the statement to fail with a message matching `re`. */
export async function rejects(fn: () => Promise<unknown>, re: RegExp): Promise<void> {
  try {
    await fn();
  } catch (e) {
    if (re.test(String(e))) return;
    throw e;
  }
  throw new Error(`expected an error matching ${re}`);
}
