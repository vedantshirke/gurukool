import { writeFileSync } from 'node:fs';

import { buildSeedSql, SEED_SQL_PATH } from './seed-data';

writeFileSync(SEED_SQL_PATH, buildSeedSql());
console.log(`wrote ${SEED_SQL_PATH}`);
