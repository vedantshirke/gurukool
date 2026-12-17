import { beforeAll, describe, expect, it } from 'vitest';

import { createDb, type Db } from './harness';

let db: Db;
beforeAll(async () => {
  db = await createDb({ seed: false });
});

describe('every foreign key has a covering index (advisor 0001)', () => {
  it('in public, each foreign key\'s columns lead some index', async () => {
    const r = await db.query<{ fk: string }>(`
      select c.conname as fk
      from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace and n.nspname = 'public'
      where c.contype = 'f'
        and not exists (
          select 1 from pg_index i
          where i.indrelid = c.conrelid
            and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] = c.conkey
        )
      order by 1`);
    expect(r.rows.map((x) => x.fk)).toEqual([]);
  });
});
