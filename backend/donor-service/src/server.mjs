import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { config, fiscalYear } from './config.mjs';
import { openDb } from './db.mjs';
import { openOpportunities } from './import/grants-gov.mjs';
import { officialDetail } from './official.mjs';
import { logToFile } from './log.mjs';
import { createQueries } from './queries.mjs';
import { startScheduler } from './scheduler.mjs';
import { extract, remoteZip } from './zip.mjs';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// .env wali websites, aur apne computer par kisi bhi port se (ng serve). API sirf public data padhne deti hai.
const isAllowed = (origin) =>
  config.origins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);

/* ---------- Query string ki jaanch ---------- */
const params = (url) => {
  const p = url.searchParams;
  const str = (name, max = 100) => (p.get(name) ?? '').trim().slice(0, max);
  const num = (name) => {
    const s = str(name);
    if (!s) return null;
    const n = Number(s);
    if (!Number.isFinite(n)) throw new HttpError(400, `"${name}" must be a number`);
    return n;
  };
  const int = (name, min, max, fallback) => Math.min(max, Math.max(min, Math.floor(num(name) ?? fallback)));
  const one = (name, allowed, fallback) => {
    const s = str(name) || fallback;
    if (!allowed.includes(s)) throw new HttpError(400, `"${name}" must be one of: ${allowed.join(', ')}`);
    return s;
  };
  const list = (name) => p.getAll(name).map((s) => s.trim().slice(0, 100)).filter(Boolean).slice(0, 100);
  return { has: (n) => p.has(n), str, num, int, one, list };
};

const TYPES = ['paid', 'approved_future', 'obligated', 'awarded'];
const period = (q, donor) => ({
  type: q.one('type', TYPES, donor.amount_type),
  from: q.int('from', 1900, 2200, donor.first_year),
  to: q.int('to', 1900, 2200, donor.last_year),
});
const awardFilters = (q, donor) => ({
  ...period(q, donor),
  q: q.str('q'), year: q.num('year'), state: q.str('state', 10), category: q.str('category', 300),
  min: q.num('min'), max: q.num('max'),
  sort: q.one('sort', ['name', 'state', 'year', 'amount', 'category'], 'year'),
  dir: q.one('dir', ['asc', 'desc'], 'desc'),
  page: q.int('page', 1, 1_000_000, 1), pageSize: q.int('pageSize', 1, 100, 10),
});

/* ---------- Thodi der yaad rakhna ---------- */
function memo(maxItems, maxAge) {
  const items = new Map();
  return {
    clear: () => items.clear(),
    async get(key, make) {
      const hit = items.get(key);
      if (hit && Date.now() - hit.at < maxAge) return hit.value;
      const value = await make();
      items.delete(key);
      items.set(key, { at: Date.now(), value });
      if (items.size > maxItems) items.delete(items.keys().next().value);
      return value;
    },
  };
}

// Excel "=..." ko formula samajh leta hai, isliye aage ' lagate hain
const csvCell = (v) => {
  let s = v === null || v === undefined || v === '' ? 'Information Not Available' : String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const CSV = [
  ['Donor', (a, d) => d.name], ['Organization Name', (a) => a.name], ['City', (a) => a.city], ['State', (a) => a.state],
  ['Country', (a) => a.country], ['Award Year', (a) => a.year], ['Award Amount (USD)', (a) => a.amount],
  ['Amount Type', (a) => a.type.replace('_', ' ')], ['Project Title', (a) => a.title], ['Grant Purpose', (a) => a.purpose],
  ['Category', (a) => a.category], ['Recipient EIN', (a) => a.ein], ['Recipient UEI', (a) => a.uei],
  ['Official Record ID', (a) => a.officialId], ['Source', (a) => a.source],
  ['Official Source Link', (a, d, base) => (a.sourceUrl.startsWith('/') ? base + a.sourceUrl : a.sourceUrl)],
];

export function createApp(db) {
  const q = createQueries(db);
  const results = memo(500, 3_600_000); // analytics + filters, sync ke baad saaf
  const live = memo(1000, 6 * 3_600_000); // official APIs ke jawab
  const files = memo(10, 3_600_000); // IRS ki XML, ek 7 MB tak ki

  const donorOr404 = (id) => {
    const d = q.donorRow(id);
    if (!d) throw new HttpError(404, 'Donor not found');
    return d;
  };

  const routes = [
    [/^\/health$/, () => q.status()],

    [/^\/donors\/facets$/, () => results.get('facets', () => q.facets())],

    [/^\/donors$/, (_, url) => {
      const p = params(url);
      return q.donors({
        q: p.str('q'), states: p.list('state'), focus: p.list('focus'), areas: p.list('area'),
        ids: p.has('ids') ? p.list('ids') : null,
        sort: p.one('sort', ['newest', 'az', 'za', 'country'], 'newest'),
        page: p.int('page', 1, 1_000_000, 1), pageSize: p.int('pageSize', 1, 100, 10),
      });
    }],

    [/^\/donors\/([\w-]+)$/, ([id]) => {
      donorOr404(id);
      return results.get(`donor|${id}`, () => q.donor(id));
    }],

    [/^\/donors\/([\w-]+)\/analytics$/, ([id], url) => {
      const f = period(params(url), donorOr404(id));
      return results.get(`a|${id}|${f.type}|${f.from}|${f.to}`, () => q.analytics(id, f));
    }],

    [/^\/donors\/([\w-]+)\/awards$/, ([id], url) => q.awards(id, awardFilters(params(url), donorOr404(id)))],

    [/^\/donors\/([\w-]+)\/recipients\/(\d+)$/, ([id, recipient]) => {
      const r = q.recipient(id, Number(recipient));
      if (!r) throw new HttpError(404, 'Recipient not found');
      return r;
    }],

    // Abhi khule grants (sirf federal agencies Grants.gov par hoti hain)
    [/^\/donors\/([\w-]+)\/opportunities$/, async ([id]) => {
      const code = donorOr404(id).grants_gov_code;
      return code ? live.get(`open|${code}`, () => openOpportunities(code)) : { total: 0, items: [] };
    }],

    [/^\/awards\/(\d+)$/, async ([id]) => {
      const award = q.award(Number(id));
      if (!award) throw new HttpError(404, 'Award not found');
      const filing = award.source === 'IRS Form 990-PF' ? q.filing(award.officialId) : null;
      const official = await live.get(`award|${id}`, () => officialDetail(award)).catch(() => null);
      return {
        ...award,
        official, // null = official API ne abhi jawab nahi diya
        filing: filing && { submitted: filing.submitted, period: filing.tax_period, reported: filing.reported_paid, itemized: filing.itemized_paid, unitemized: filing.unitemized_paid },
      };
    }],
  ];

  async function csv(req, res, id, url) {
    const donor = donorOr404(id);
    const f = awardFilters(params(url), donor);
    const base = config.publicUrl || `http://${req.headers.host}/api`;
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="award-history-${id}.csv"`,
    });
    let chunk = `﻿${CSV.map(([title]) => title).join(',')}\r\n`;
    let n = 0;
    for (const a of q.awardRows(id, f)) {
      chunk += `${CSV.map(([, pick]) => csvCell(pick(a, donor, base))).join(',')}\r\n`;
      if (++n % 2000 === 0) {
        if (res.destroyed) return;
        if (!res.write(chunk)) await new Promise((ok) => res.once('drain', ok).once('close', ok));
        chunk = '';
      }
    }
    res.end(chunk);
  }

  // IRS ki asli XML filing, seedhe IRS ke zip se
  async function filingXml(res, objectId) {
    const f = q.filing(objectId);
    if (!f) throw new HttpError(404, 'Filing not found');
    const xml = await files.get(objectId, async () =>
      extract(await remoteZip(f.zip), { offset: f.zip_offset, size: f.zip_size, fullSize: f.full_size, method: f.method }),
    );
    res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8', 'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'" });
    res.end(xml);
  }

  async function handle(req, res) {
    const origin = req.headers.origin;
    res.setHeader('Vary', 'Origin, Accept-Encoding');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (origin && isAllowed(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
      return res.end();
    }

    try {
      if (req.method !== 'GET') throw new HttpError(405, 'Only GET is supported');
      const url = new URL(req.url, 'http://localhost');
      if (!url.pathname.startsWith('/api/')) throw new HttpError(404, 'Not found');
      const path = url.pathname.slice(4);

      let m = path.match(/^\/donors\/([\w-]+)\/awards\.csv$/);
      if (m) return await csv(req, res, m[1], url);
      m = path.match(/^\/filings\/(\d{18})\.xml$/);
      if (m) return await filingXml(res, m[1]);

      for (const [pattern, run] of routes) {
        m = path.match(pattern);
        if (!m) continue;
        let body = Buffer.from(JSON.stringify(await run(m.slice(1), url)));
        const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=300' };
        if (body.length > 2000 && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
          body = gzipSync(body);
          headers['Content-Encoding'] = 'gzip';
        }
        res.writeHead(200, headers);
        return res.end(body);
      }
      throw new HttpError(404, 'Not found');
    } catch (e) {
      if (!e.status || !(e instanceof HttpError)) console.error(req.url, e);
      if (res.headersSent) return res.destroy();
      const status = e instanceof HttpError ? e.status : 500;
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ message: status === 500 ? 'Something went wrong. Please try again.' : e.message }));
    }
  }

  return { handle, refresh: () => results.clear() };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  logToFile();
  const db = openDb();
  const app = createApp(db);
  // Recipients ki poori list ek baar padh lo: baad me har donor ka hisaab disk par idhar-udhar nahi bhatakta
  db.prepare('SELECT SUM(LENGTH(name)) + SUM(LENGTH(kind)) FROM recipients').get();
  startScheduler(db, app.refresh);
  // Sync haath se bhi chal sakti hai: naya data aate hi purane jawab bhool jao
  let version = null;
  setInterval(() => {
    const now = db.prepare("SELECT MAX(id) v FROM sync_runs WHERE source = 'stats' AND ok = 1").get().v;
    if (now !== version) app.refresh();
    version = now;
  }, 30_000);
  createServer(app.handle).listen(config.port, config.host, () =>
    console.log(`Donor service: http://localhost:${config.port}/api/health  (FY${fiscalYear()})`),
  );
}
