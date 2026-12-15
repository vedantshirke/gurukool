import { beforeAll, describe, expect, it } from 'vitest';

import { as, asAnon, count, createDb, newTutor, rejects, type Db } from './harness';

let db: Db;

beforeAll(async () => {
  db = await createDb({ seed: false });
});

describe('AC-100.5 delete_my_account()', () => {
  it("removes the caller's auth user, tutor, batches and students — and nobody else's", async () => {
    const A = await newTutor(db, 'Asha');
    const B = await newTutor(db, 'Bina');
    for (const t of [A, B]) {
      await as(db, t.userId, async (tx) => {
        const b = (await tx.query<{ id: string }>(`insert into batches (name, days, starts_at, ends_at, monthly_fee, due_day) values ('M', array['mon'], '17:00', '18:00', 0, 5) returning id`)).rows[0]!.id;
        await tx.query(`insert into students (batch_id, name, parent_name, parent_phone, monthly_fee, due_day, joined_on) values ($1, 'R', 'P', '+919850012345', 0, 5, '2026-12-01')`, [b]);
      }, { commit: true });
    }
    await as(db, A.userId, (tx) => tx.query('select delete_my_account()'), { commit: true });
    expect(await count(db, 'select * from auth.users where id = $1', [A.userId])).toBe(0);
    expect(await count(db, 'select * from tutors where id = $1', [A.tutorId])).toBe(0);
    expect(await count(db, 'select * from batches where tutor_id = $1', [A.tutorId])).toBe(0);
    expect(await count(db, 'select * from students where tutor_id = $1', [A.tutorId])).toBe(0);
    expect(await count(db, 'select * from students where tutor_id = $1', [B.tutorId])).toBe(1);
    expect(await count(db, 'select * from auth.users where id = $1', [B.userId])).toBe(1);
  });

  it('anon cannot call it', async () => {
    await asAnon(db, async (tx) => {
      await rejects(() => tx.query('select delete_my_account()'), /permission denied/);
    });
  });
});

describe('trigger functions are not callable', () => {
  it('anon and signed-in users cannot execute them', async () => {
    const r = await db.query<{ fn: string; anon: boolean; authed: boolean }>(`
      select p.proname as fn, has_function_privilege('anon', p.oid, 'execute') as anon,
             has_function_privilege('authenticated', p.oid, 'execute') as authed
      from pg_proc p where p.proname in ('tutors_before_insert', 'set_updated_at') order by 1`);
    expect(r.rows).toEqual([
      { fn: 'set_updated_at', anon: false, authed: false },
      { fn: 'tutors_before_insert', anon: false, authed: false },
    ]);
  });
});
