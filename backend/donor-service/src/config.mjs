import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const envFile = join(ROOT, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
const number = (name, fallback) => {
  const n = Number(env[name]);
  return env[name] !== undefined && env[name] !== '' && Number.isFinite(n) ? n : fallback;
};

export const config = {
  port: number('PORT', 4300),
  host: env.HOST || '127.0.0.1', // sirf isi computer se. Bahar se IIS / nginx ke raaste
  publicUrl: (env.PUBLIC_URL || '').replace(/\/$/, ''),
  logFile: env.LOG_FILE ? resolve(ROOT, env.LOG_FILE) : '',
  dbFile: resolve(ROOT, env.DB_FILE || './data/donors.db'),
  origins: (env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',').map((s) => s.trim()),
  fromYear: number('FROM_YEAR', 2021),
  foundationLimit: number('IRS_FOUNDATION_LIMIT', 2000),
  syncEveryHours: number('SYNC_EVERY_HOURS', 24),
  simplerKey: env.SIMPLER_GRANTS_API_KEY || '',
};

// Federal fiscal year: 1 Oct 2025 se FY2026 shuru
export const fiscalYear = (d = new Date()) => d.getUTCFullYear() + (d.getUTCMonth() >= 9 ? 1 : 0);
