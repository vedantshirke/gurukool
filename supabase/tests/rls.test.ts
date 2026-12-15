import { beforeAll, describe, expect, it } from 'vitest';

import { as, asAnon, count, createDb, denied, newTutor, newUser, rejects, type Db } from './harness';

let db: Db;
let A: Awaited<ReturnType<typeof newTutor>>;
let B: Awaited<ReturnType<typeof newTutor>>;
let batchA: string;
let batchB: string;

const addBatch = (name: string) =>
  `insert into batches (name, days, starts_at, ends_at, monthly_fee, due_day) values ('${name}', array['mon'], '17:00', '18:00', 100000, 5) returning id`;
const addStudent = (batchId: string, name = 'Riya') =>
  `insert into students (batch_id, name, parent_name, parent_phone, monthly_fee, due_day, joined_on) values ('${batchId}', '${name}', 'Mrs. P', '+919850012345', 100000, 5, '2026-12-01') returning id`;

beforeAll(async () => {
  db = await createDb({ seed: false });
  A = await newTutor(db, 'Asha');
  B = await newTutor(db, 'Bina');
  batchA = await as(db, A.userId, async (tx) => (await tx.query<{ id: string }>(addBatch('A maths'))).rows[0]!.id, { commit: true });
  batchB = await as(db, B.userId, async (tx) => (await tx.query<{ id: string }>(addBatch('B maths'))).rows[0]!.id, { commit: true });
  await as(db, B.userId, (tx) => tx.query(addStudent(batchB, 'Bstudent')), { commit: true });
});

describe('AC-100.2 one tutor per account; nobody else sees it', () => {
  it('a tutor sees only their own tutor row, batches and students', async () => {
    await as(db, A.userId, async (tx) => {
      expect(await count(tx, 'select * from tutors')).toBe(1);
      expect((await tx.query<{ name: string }>('select name from tutors')).rows[0]!.name).toBe('Asha');
      expect(await count(tx, 'select * from batches')).toBe(1);
      expect(await count(tx, 'select * from students')).toBe(0);
    });
  });

  it('new rows get the tutor id by default and are readable straight away', async () => {
    await as(db, A.userId, async (tx) => {
      const id = (await tx.query<{ id: string }>(addStudent(batchA))).rows[0]!.id;
      const r = await tx.query<{ tutor_id: string }>('select tutor_id from students where id = $1', [id]);
      expect(r.rows[0]!.tutor_id).toBe(A.tutorId);
    });
  });

  it("can't update or read another tutor's rows", async () => {
    await as(db, A.userId, async (tx) => {
      await denied(() => tx.query(`update batches set name = 'hacked' where id = $1 returning id`, [batchB]));
      await denied(() => tx.query(`update tutors set name = 'hacked' where id = $1 returning id`, [B.tutorId]));
      await denied(() => tx.query(`select * from students where tutor_id = $1`, [B.tutorId]));
    });
  });

  it("can't insert rows for another tutor", async () => {
    await as(db, A.userId, async (tx) => {
      await denied(() => tx.query(`insert into batches (tutor_id, name, days, starts_at, ends_at, monthly_fee, due_day) values ($1, 'x', array['mon'], '17:00', '18:00', 0, 5)`, [B.tutorId]));
    });
  });

  it("can't put a student in another tutor's batch, even with a guessed id", async () => {
    await as(db, A.userId, async (tx) => {
      await rejects(() => tx.query(addStudent(batchB)), /foreign key/);
    });
  });

  it("can't move an own student to another tutor", async () => {
    await as(db, A.userId, async (tx) => {
      const id = (await tx.query<{ id: string }>(addStudent(batchA))).rows[0]!.id;
      await denied(() => tx.query(`update students set tutor_id = $1, batch_id = $2 where id = $3`, [B.tutorId, batchB, id]), /foreign key/);
    });
  });

  it('a second tutor row for the same user is rejected', async () => {
    await as(db, A.userId, async (tx) => {
      await rejects(() => tx.query(`insert into tutors (name, class_name, locale) values ('Again', 'Again', 'en')`), /duplicate key|unique/);
    });
  });

  it('a signed-in user without a tutor row sees nothing and can add no batch', async () => {
    const u = await newUser(db);
    await as(db, u.id, async (tx) => {
      expect(await count(tx, 'select * from tutors')).toBe(0);
      expect(await count(tx, 'select * from batches')).toBe(0);
      await rejects(() => tx.query(addBatch('x')), /null value|row-level security/);
    });
  });

  it('anon reads and writes nothing', async () => {
    await asAnon(db, async (tx) => {
      await denied(() => tx.query('select * from tutors'));
      await denied(() => tx.query('select * from batches'));
      await denied(() => tx.query('select * from students'));
      await denied(() => tx.query(addBatch('x')));
    });
  });

  it('nothing can be deleted from the app', async () => {
    await as(db, A.userId, async (tx) => {
      await denied(() => tx.query('delete from batches returning id'));
      await denied(() => tx.query('delete from tutors returning id'));
    });
  });
});

describe('AC-100.3 protected tutor columns', () => {
  it('plan, phone, owner and id cannot be changed', async () => {
    await as(db, A.userId, async (tx) => {
      for (const set of [`plan = 'pro'`, `plan_renews_at = now()`, `plan_cancelled = true`, `phone = '+919999999999'`, `user_id = '${B.userId}'`, `id = gen_random_uuid()`]) {
        await rejects(() => tx.query(`update tutors set ${set}`), /permission denied/);
      }
    });
  });

  it('own details can be changed', async () => {
    await as(db, A.userId, async (tx) => {
      const r = await tx.query<{ town: string }>(`update tutors set town = 'Pune', templates = '{"en":{"feeDue":"Hi"}}' returning town`);
      expect(r.rows[0]!.town).toBe('Pune');
    });
  });

  it('insert takes the owner and phone from the signed-in user, whatever is sent', async () => {
    const u = await newUser(db);
    await as(db, u.id, async (tx) => {
      await rejects(() => tx.query(`insert into tutors (name, class_name, locale, plan) values ('X', 'X', 'en', 'pro')`), /permission denied/);
      await rejects(() => tx.query(`insert into tutors (name, class_name, locale, phone) values ('X', 'X', 'en', '+919999999999')`), /permission denied/);
      const r = await tx.query<{ phone: string; user_id: string; plan: string }>(`insert into tutors (name, class_name, locale) values ('X', 'X', 'en') returning phone, user_id, plan`);
      expect(r.rows[0]).toEqual({ phone: u.phone, user_id: u.id, plan: 'free' });
    });
  });

  it('updated_at moves on update', async () => {
    await db.query(`update tutors set updated_at = '2020-01-01' where id = $1`, [A.tutorId]);
    await as(db, A.userId, async (tx) => {
      const r = await tx.query<{ t: string }>(`update tutors set town = 'Satara' returning updated_at::text as t`);
      expect(r.rows[0]!.t > '2021').toBe(true);
    });
  });
});
