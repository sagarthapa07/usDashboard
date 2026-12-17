// npm run live: live par daalne ka sab kuch ek folder me -> dist/live
//   website/        IIS site ke folder me
//   donor-service/  server par kahin bhi (jaise C:\donor-service), database ke saath
//   KAISE-KAREIN.txt
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const SITE = 'https://newdesign.grantsforus.app';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const service = join(root, 'backend/donor-service');
const out = join(root, 'dist/live');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'donor-service/data'), { recursive: true });

console.log('1/3 Website ban rahi hai...');
const build = spawnSync(
  process.execPath,
  [join(root, 'node_modules/@angular/cli/bin/ng.js'), 'build', '--configuration', 'production,iis', '--output-path', join(out, 'build')],
  { cwd: root, stdio: 'inherit' },
);
if (build.status !== 0) process.exit(build.status ?? 1);
cpSync(join(out, 'build/browser'), join(out, 'website'), { recursive: true });
rmSync(join(out, 'build'), { recursive: true, force: true });

console.log('2/3 Donor service copy ho rahi hai...');
for (const name of ['src', 'package.json', 'README.md', '.env.example', 'install-windows.ps1'])
  cpSync(join(service, name), join(out, 'donor-service', name), { recursive: true });

// Live ki .env: sirf pata, database aur log badalte hain. Baaki settings aapki apni .env se.
const own = join(service, '.env');
const live = { HOST: '127.0.0.1', DB_FILE: './data/donors.db', PUBLIC_URL: `${SITE}/donor-api`, LOG_FILE: './logs/service.log' };
let env = readFileSync(join(service, '.env.example'), 'utf8');
const mine = existsSync(own)
  ? Object.fromEntries(readFileSync(own, 'utf8').split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
  : {};
for (const [key, value] of Object.entries({ ...mine, ...live })) env = env.replace(new RegExp(`^${key}=.*$`, 'm'), () => `${key}=${value}`);
writeFileSync(join(out, 'donor-service/.env'), env);

console.log('3/3 Database copy ho raha hai (2 GB, kuch minute)...');
const source = resolve(service, mine.DB_FILE || './data/donors.db');
const target = join(out, 'donor-service/data/donors.db');
// VACUUM INTO: API chalti ho tab bhi poori aur sahi copy
const db = new DatabaseSync(source, { readOnly: true });
db.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
db.close();
const copy = new DatabaseSync(target, { readOnly: true });
const check = copy.prepare('PRAGMA quick_check').get().quick_check;
const donors = copy.prepare('SELECT COUNT(*) n FROM donors WHERE active = 1').get().n;
copy.close();
if (check !== 'ok' || !donors) throw new Error(`Database copy sahi nahi hai: ${check}, ${donors} donors`);

cpSync(join(root, 'deployment/KAISE-KAREIN.txt'), join(out, 'KAISE-KAREIN.txt'));
console.log(`\nTaiyaar: ${out}\nDatabase: ${donors} donors, ${(statSync(target).size / 1e9).toFixed(1)} GB\nAage ke step: KAISE-KAREIN.txt`);
