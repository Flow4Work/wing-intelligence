// Build the public seed snapshot (seed/workspace.sqlite) from the local working database.
//   1. VACUUM INTO  - a file copy would miss frames that still live in the WAL
//   2. drop sessions - no visitor or owner session is published
//   3. mask e-mail addresses in free text (same rule the public API applies to viewers)
// Run before publishing a new seed:  node scripts/public-seed.mjs
import { DatabaseSync } from 'node:sqlite';
import { existsSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve(process.env.INTEL_DB || 'data/workspace.sqlite');
const target = resolve(process.env.INTEL_SEED || 'seed/workspace.sqlite');
const staging = target + '.tmp';
const EMAIL = /(?:mailto:)?[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi;
const sqlString = (p) => "'" + p.replace(/\\/g, '/').replace(/'/g, "''") + "'";

if (!existsSync(source)) { console.error('public-seed: working database not found: ' + source); process.exit(1); }
for (const f of [staging, staging + '-wal', staging + '-shm']) if (existsSync(f)) unlinkSync(f);

const live = new DatabaseSync(source, { readOnly: true });
live.exec('PRAGMA busy_timeout=5000');
live.exec('VACUUM INTO ' + sqlString(staging));
live.close();

const seed = new DatabaseSync(staging);
seed.exec('PRAGMA journal_mode=DELETE');
seed.exec('PRAGMA busy_timeout=5000');
const sessions = seed.prepare('SELECT COUNT(*) c FROM sessions').get().c;
seed.exec('DELETE FROM sessions');
let masked = 0;
const rows = seed.prepare('SELECT id, kind, fields FROM entries').all();
const update = seed.prepare('UPDATE entries SET fields=? WHERE id=?');
for (const row of rows) {
  let fields; try { fields = JSON.parse(row.fields); } catch { continue; }
  let changed = false;
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value !== 'string' || !value.includes('@')) continue;
    const next = value.replace(EMAIL, '');
    if (next === value) continue;
    fields[name] = next; changed = true; masked++;
    // keep the "a contact route exists in the bio" signal the scorer relies on, without publishing the address
    if (row.kind === 'creator' && name === 'biography') fields.bioContactAvailable = 'Yes';
  }
  if (changed) update.run(JSON.stringify(fields), row.id);
}
seed.exec('VACUUM');
const integrity = seed.prepare('PRAGMA integrity_check').get().integrity_check;
const left = seed.prepare("SELECT COUNT(*) c FROM entries WHERE fields LIKE '%@%.%' AND kind != 'creator'").get().c;
seed.close();
if (integrity !== 'ok') { console.error('public-seed: integrity check failed: ' + integrity); process.exit(1); }
for (const f of [target + '-wal', target + '-shm']) if (existsSync(f)) unlinkSync(f);
renameSync(staging, target);
console.log(`public-seed: ${target} · ${rows.length} entries · sessions removed ${sessions} · e-mail values masked ${masked} · ${(statSync(target).size / 1048576).toFixed(2)} MB`);
