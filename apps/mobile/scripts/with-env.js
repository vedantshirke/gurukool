#!/usr/bin/env node
/**
 * Runs a command with the Supabase env for a target (spec 100, README → Backend):
 *   local — the local stack (`npm run db:start`): URL and publishable key from `supabase status`, with the URL's host
 *           swapped for this computer's LAN IP so a phone or emulator can reach it (override: SUPABASE_HOST=10.0.2.2).
 *   cloud — the hosted gurukool-dev project: values from apps/mobile/.env.cloud (git-ignored; copy .env.cloud.example).
 * EXPO_PUBLIC_DATA_SOURCE is set to `supabase` either way. No dependencies.
 */
const { execSync, spawn } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const [target, ...cmd] = process.argv.slice(2);
if (!['local', 'cloud'].includes(target) || cmd.length === 0) {
  console.error('usage: node scripts/with-env.js <local|cloud> <command…>');
  process.exit(1);
}

function lanIp() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) return a.address;
  }
  return '127.0.0.1';
}

function parseEnv(text) {
  const out = {};
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

const env = { ...process.env, EXPO_PUBLIC_DATA_SOURCE: 'supabase' };
if (target === 'local') {
  const status = parseEnv(execSync('npx -y supabase@3.2.0 status -o env', { cwd: path.join(__dirname, '..', '..', '..'), encoding: 'utf8' }));
  const url = new URL(status.API_URL);
  url.hostname = process.env.SUPABASE_HOST ?? lanIp();
  env.EXPO_PUBLIC_SUPABASE_URL = url.toString().replace(/\/$/, '');
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = status.PUBLISHABLE_KEY ?? status.ANON_KEY;
} else {
  const file = path.join(__dirname, '..', '.env.cloud');
  if (!existsSync(file)) {
    console.error('apps/mobile/.env.cloud is missing — copy .env.cloud.example (README → Backend).');
    process.exit(1);
  }
  Object.assign(env, parseEnv(readFileSync(file, 'utf8')), { EXPO_PUBLIC_DATA_SOURCE: 'supabase' });
}
console.log(`[with-env] ${target}: ${env.EXPO_PUBLIC_SUPABASE_URL}`);
spawn(cmd[0], cmd.slice(1), { stdio: 'inherit', env, shell: process.platform === 'win32' }).on('exit', (code) => process.exit(code ?? 0));
