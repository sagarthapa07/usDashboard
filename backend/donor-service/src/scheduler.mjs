import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, config } from './config.mjs';

const HOUR = 3_600_000;

/* Har SYNC_EVERY_HOURS ghante me sync. Alag process me, taaki API na ruke.
   Har 15 minute me dekhta hai ki waqt hua ya nahi, isliye server restart hone par bhi gadbad nahi. */
export function startScheduler(db, onDone) {
  if (!config.syncEveryHours) return;
  let child = null;

  const check = () => {
    if (child) return;
    const last = db.prepare("SELECT MAX(started) t FROM sync_runs WHERE source = 'bmf'").get().t;
    if (last && Date.now() - Date.parse(last) < config.syncEveryHours * HOUR) return;
    // Koi haath se "npm run sync" chala raha ho
    const busy = db.prepare('SELECT 1 FROM sync_runs WHERE finished IS NULL AND started > ?').get(new Date(Date.now() - 12 * HOUR).toISOString());
    if (busy) return;

    console.log('Scheduled sync started');
    child = spawn(process.execPath, ['--no-warnings', join(ROOT, 'src/sync.mjs')], { stdio: 'inherit' });
    child.on('exit', (code) => {
      console.log(`Scheduled sync finished (code ${code})`);
      child = null;
      onDone();
    });
  };

  setTimeout(check, 10_000);
  setInterval(check, 15 * 60_000);
}
