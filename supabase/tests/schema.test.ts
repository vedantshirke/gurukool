import { beforeAll, describe, it } from 'vitest';

import { as, createDb, newTutor, rejects, type Db } from './harness';

let db: Db;
let A: Awaited<ReturnType<typeof newTutor>>;
let batch: string;

beforeAll(async () => {
  db = await createDb({ seed: false });
  A = await newTutor(db);
  batch = await as(db, A.userId, async (tx) =>
    (await tx.query<{ id: string }>(`insert into batches (name, days, starts_at, ends_at, monthly_fee, due_day) values ('M', array['mon'], '17:00', '18:00', 0, 5) returning id`)).rows[0]!.id, { commit: true });
});

const tutorUpdate = (set: string) => () => as(db, A.userId, (tx) => tx.query(`update tutors set ${set}`));
const batchInsert = (cols: Record<string, string>) => () => {
  const row = { name: `'M'`, days: `array['mon']`, starts_at: `'17:00'`, ends_at: `'18:00'`, monthly_fee: '0', due_day: '5', ...cols };
  return as(db, A.userId, (tx) => tx.query(`insert into batches (${Object.keys(row).join(', ')}) values (${Object.values(row).join(', ')})`));
};
const studentInsert = (cols: Record<string, string>) => () => {
  const row = { batch_id: `'${batch}'`, name: `'R'`, parent_name: `'P'`, parent_phone: `'+919850012345'`, monthly_fee: '0', due_day: '5', joined_on: `'2026-12-01'`, ...cols };
  return as(db, A.userId, (tx) => tx.query(`insert into students (${Object.keys(row).join(', ')}) values (${Object.values(row).join(', ')})`));
};

describe('AC-100.4 checks reject what the contracts reject', () => {
  it('tutor: bad VPA, unknown locale, long receipt address, unknown teaching, empty name', async () => {
    await rejects(tutorUpdate(`upi_vpa = 'not-a-vpa'`), /check/);
    await rejects(tutorUpdate(`locale = 'fr'`), /check/);
    await rejects(tutorUpdate(`message_locale = 'gu'`), /check/);
    await rejects(tutorUpdate(`receipt_address = repeat('x', 121)`), /check/);
    await rejects(tutorUpdate(`teaches = array['cooking']`), /check/);
    await rejects(tutorUpdate(`name = ''`), /check/);
    await rejects(tutorUpdate(`templates = '[]'`), /check/);
  });

  it('batch: negative fee, due day outside 1–28, empty or unknown days, bad time', async () => {
    await rejects(batchInsert({ monthly_fee: '-1' }), /check/);
    await rejects(batchInsert({ due_day: '0' }), /check/);
    await rejects(batchInsert({ due_day: '29' }), /check/);
    await rejects(batchInsert({ days: `array[]::text[]` }), /check/);
    await rejects(batchInsert({ days: `array['funday']` }), /check/);
    await rejects(batchInsert({ starts_at: `'24:00'` }), /check/);
    await rejects(batchInsert({ ends_at: `'5pm'` }), /check/);
  });

  it('student: bad parent phone, roll 0, unknown parent language, due day 31', async () => {
    await rejects(studentInsert({ parent_phone: `'9850012345'` }), /check/);
    await rejects(studentInsert({ parent_phone: `'+9198500123'` }), /check/);
    await rejects(studentInsert({ roll_no: '0' }), /check/);
    await rejects(studentInsert({ parent_locale: `'ta'` }), /check/);
    await rejects(studentInsert({ due_day: '31' }), /check/);
    await rejects(studentInsert({ monthly_fee: '-100' }), /check/);
  });
});
