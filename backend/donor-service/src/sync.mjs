// npm run sync            -> sab sources
// npm run sync -- nih     -> sirf ek (bmf | irs | usaspending | nih | interests | stats)
// npm run sync -- compact -> pehle bade import ke baad ek baar
import { compact } from './compact.mjs';
import { openDb } from './db.mjs';
import { importInterests } from './import/grants-gov.mjs';
import { import990pf } from './import/irs-990pf.mjs';
import { importBmf } from './import/irs-bmf.mjs';
import { importNih } from './import/nih.mjs';
import { importUsaspending } from './import/usaspending.mjs';
import { logToFile } from './log.mjs';
import { refreshStats } from './stats.mjs';

logToFile();

const STEPS = {
  bmf: importBmf,
  irs: import990pf,
  usaspending: importUsaspending,
  nih: importNih,
  interests: importInterests,
  stats: ({ db }) => refreshStats(db),
  compact: ({ db }) => compact(db),
};

const asked = process.argv.slice(2);
const unknown = asked.filter((s) => !STEPS[s]);
if (unknown.length) {
  console.error(`Unknown source: ${unknown.join(', ')}. Use: ${Object.keys(STEPS).join(', ')}`);
  process.exit(2);
}
const steps = asked.length ? [...new Set([...asked, 'stats'])] : Object.keys(STEPS).filter((s) => s !== 'compact');

const db = openDb();
const now = () => new Date().toISOString();
const log = (line) => console.log(`${now().slice(0, 19).replace('T', ' ')}  ${line}`);
const meta = {
  get: (key) => db.prepare('SELECT value FROM meta WHERE key = ?').get(key)?.value ?? null,
  set: (key, value) => db.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)').run(key, value),
};

const start = db.prepare('INSERT INTO sync_runs (source, started) VALUES (?, ?)');
const finish = db.prepare('UPDATE sync_runs SET finished = ?, ok = ?, records = ?, message = ? WHERE id = ?');
let failed = false;

// Ek source fail ho to baaki phir bhi chalte hain, purana data waisa hi rehta hai
for (const name of steps) {
  const run = start.run(name, now()).lastInsertRowid;
  log(`--- ${name}`);
  try {
    const records = await STEPS[name]({ db, log, meta });
    finish.run(now(), 1, records, null, run);
    log(`--- ${name} done: ${records}`);
  } catch (e) {
    failed = true;
    finish.run(now(), 0, null, String(e.message).slice(0, 500), run);
    console.error(`--- ${name} FAILED:`, e);
  }
}
db.close();
process.exit(failed ? 1 : 0);
