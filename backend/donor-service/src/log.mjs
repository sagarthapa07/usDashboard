import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { format } from 'node:util';
import { config } from './config.mjs';

// Live server par koi console nahi dekhta: .env me LOG_FILE ho to sab kuch us file me bhi likha jata hai
export function logToFile(file = config.logFile) {
  if (!file) return;
  mkdirSync(dirname(file), { recursive: true });
  if (existsSync(file) && statSync(file).size > 5_000_000) renameSync(file, `${file}.old`);
  for (const level of ['log', 'error']) {
    const print = console[level];
    console[level] = (...args) => {
      print(...args);
      try {
        appendFileSync(file, `${new Date().toISOString()} ${level === 'error' ? 'ERROR ' : ''}${format(...args)}\n`);
      } catch {}
    };
  }
}
