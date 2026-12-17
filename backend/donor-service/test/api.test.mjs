import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test, { after, before } from 'node:test';
import { config } from '../src/config.mjs';
import { compact } from '../src/compact.mjs';
import { openDb } from '../src/db.mjs';
import { saveFiling } from '../src/import/irs-990pf.mjs';
import { parse990pf } from '../src/import/parse-990pf.mjs';
import { createApp } from '../src/server.mjs';
import { refreshStats } from '../src/stats.mjs';
import { filingXml, org } from './fixture.mjs';

let server;
let base;
let db;
const get = async (path, options) => {
  const res = await fetch(base + path, options);
  return { status: res.status, headers: res.headers, body: /json/.test(res.headers.get('content-type')) ? await res.json() : await res.text() };
};
const put = (id, xml) => {
  const f = parse990pf(xml);
  db.prepare('INSERT INTO filings (object_id, ein, tax_period) VALUES (?, ?, ?)').run(id, f.ein, f.taxPeriod);
  saveFiling(db, id, f);
};

before(async () => {
  db = openDb(':memory:');
  db.prepare("INSERT INTO bmf VALUES ('987654321', 'HARBOR YOUTH ALLIANCE', 'HARBOR YOUTH ALLIANCE|MA', 'BOSTON', 'MA', 'O20', '15', 0)").run();
  put('202500000000000001', filingXml({ submitted: '2025-05-01T00:00:00Z', paid: [org('WRONG OLD GRANT', 77)] }));
  put('202500000000000002', filingXml({ submitted: '2025-09-01T00:00:00Z' })); // amended
  put('202400000000000001', filingXml({ year: 2023, submitted: '2024-05-01T00:00:00Z', paid: [org('The Harbor Youth Alliance', 500), org('=CMD()', 100, 'AUSTIN', 'TX')], future: [], total: 600 }));
  refreshStats(db);
  server = createServer(createApp(db).handle).listen(0);
  await new Promise((ok) => server.once('listening', ok));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const ID = 'ein-123456789';

test('analytics: only paid, itemized money; amended filing replaces the old one', async () => {
  const { body: a } = await get(`/donors/${ID}/analytics`);
  // 2024: 1000 + 200 + 300 + 400, 2023: 500 + 100. "See attached" 5000 alag, future 9000 alag
  assert.equal(a.total, 2500);
  assert.equal(a.awards, 6);
  assert.equal(a.unitemized, 5000);
  assert.equal(a.median, 350);
  assert.equal(a.recipients, 4); // vyakti nahi gina
  assert.equal(a.individuals, 1);
  assert.equal(a.repeat, 1); // Harbor Youth Alliance dono saal, EIN se mila
  assert.equal(a.firstTime, 3);
  assert.equal(a.largest.name, 'Harbor Youth Alliance Inc');
  assert.deepEqual(a.years.map((y) => [y.year, y.total]), [[2023, 600], [2024, 1900]]);
  assert.equal(a.states.find((s) => s.state === 'OUTSIDE').total, 400);

  const one = (await get(`/donors/${ID}/analytics?from=2024&to=2024`)).body;
  assert.equal(one.total, 1900);
  const future = (await get(`/donors/${ID}/analytics?type=approved_future`)).body;
  assert.equal(future.total, 9000);
});

test('donor: profile and filing check', async () => {
  const { body: d } = await get(`/donors/${ID}`);
  assert.equal(d.name, 'Test Foundation');
  assert.equal(d.ein, '123456789');
  assert.equal(d.acceptsApplications, true);
  const f = d.filings[0];
  assert.equal(f.reported, f.itemized + f.unitemized);
  assert.equal(d.filings.length, 2);
});

test('donor search: filters, EIN, paging', async () => {
  const n = async (query) => (await get(`/donors?${query}`)).body.total;
  assert.equal(await n(''), 1);
  assert.equal(await n('q=test%20found'), 1);
  assert.equal(await n('q=12-3456789'), 1);
  assert.equal(await n('q=100%25'), 0);
  assert.equal(await n('state=Massachusetts'), 1);
  assert.equal(await n('state=Federal%20Government'), 0);
  assert.equal(await n('focus=Texas'), 1);
  assert.equal(await n('focus=Ohio'), 0);
  assert.equal(await n('area=Youth'), 1);
  assert.equal(await n('ids=ein-1'), 0);
  assert.equal(await n('ids='), 0);
  const facets = (await get('/donors/facets')).body;
  assert.deepEqual(facets.states, ['Federal Government', 'Massachusetts']);
});

test('awards: search, filters, sort, paging; people are not named', async () => {
  const rows = async (query) => (await get(`/donors/${ID}/awards?${query}`)).body;
  assert.equal((await rows('')).total, 6);
  assert.equal((await rows('q=harbor')).total, 2);
  assert.equal((await rows('state=TX')).items[0].city, 'Austin');
  assert.equal((await rows('state=OUTSIDE')).total, 1);
  assert.equal((await rows('min=400&max=500')).total, 2);
  assert.equal((await rows('category=Youth')).total, 2);
  const top = await rows('sort=amount&dir=desc&pageSize=2&page=2');
  assert.deepEqual(top.items.map((r) => r.amount), [400, 300]);
  assert.ok(!JSON.stringify(await rows('pageSize=100')).includes('JANE'));
});

test('recipient history and bad input', async () => {
  const harbor = (await get(`/donors/${ID}/awards?q=harbor`)).body.items[0];
  const { body: r } = await get(`/donors/${ID}/recipients/${harbor.recipientId}`);
  assert.equal(r.ein, '987654321');
  assert.equal(r.totals.find((t) => t.type === 'paid').total, 1500);
  assert.equal(r.totals.find((t) => t.type === 'approved_future').total, 9000);
  assert.equal((await get('/donors/ein-000')).status, 404);
  assert.equal((await get(`/donors/${ID}/awards?sort=drop`)).status, 400);
  assert.equal((await get(`/donors/${ID}/awards?min=abc`)).status, 400);
  assert.equal((await get('/donors', { method: 'POST' })).status, 405);
});

test('CSV has every filtered row and no Excel formulas; CORS only for our sites', async () => {
  const { body, headers } = await get(`/donors/${ID}/awards.csv?state=TX`, { headers: { Origin: config.origins[0] } });
  const lines = body.trim().split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes("'=CMD()"));
  assert.equal(headers.get('access-control-allow-origin'), config.origins[0]);
  const allowed = async (origin) => (await get('/donors', { headers: { Origin: origin } })).headers.get('access-control-allow-origin');
  for (const ok of ['http://localhost:3000', 'http://localhost:4200', 'http://127.0.0.1:3000', 'http://[::1]:3000']) assert.equal(await allowed(ok), ok);
  for (const no of ['https://evil.example', 'http://localhost.evil.example', 'https://evil.example/http://localhost:3000']) assert.equal(await allowed(no), null);
});

test('compact keeps every award', async () => {
  const before = (await get(`/donors/${ID}/analytics`)).body;
  assert.equal(compact(db), 7 + 1); // 6 paid + "see attached" + 1 future
  assert.deepEqual((await get(`/donors/${ID}/analytics?to=2024`)).body.total, before.total);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type = 'index' AND tbl_name = 'awards' AND sql IS NOT NULL").get().n, 3);
});
