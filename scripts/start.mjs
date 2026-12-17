// npm start: donor API (port 4300) + Angular (ng serve), dono ek saath. Ctrl + C se dono band.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const service = join(root, 'backend/donor-service');

// Donor API pehle se chal rahi ho (doosre terminal me) to dobara nahi chalate
const running = await fetch('http://localhost:4300/api/health', { signal: AbortSignal.timeout(3000) })
  .then((r) => r.ok)
  .catch(() => false);

let api;
if (running) console.log('Donor API: already running on port 4300');
else {
  api = spawn(process.execPath, ['--no-warnings', 'src/server.mjs'], { cwd: service, stdio: 'inherit' });
  api.on('exit', (code) => code && console.error(`Donor API stopped (code ${code}). Donor Search will not load.`));
}

const ng = spawn(process.execPath, [join(root, 'node_modules/@angular/cli/bin/ng.js'), 'serve', ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
});

const stop = () => {
  ng.kill();
  api?.kill();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
ng.on('exit', (code) => {
  api?.kill();
  process.exit(code ?? 0);
});
