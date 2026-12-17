import assert from 'node:assert/strict';
import test from 'node:test';
import { config } from '../src/config.mjs';
import { openDb } from '../src/db.mjs';
import { syncPlan, usaspendingStore } from '../src/import/usaspending.mjs';
import { refreshStats } from '../src/stats.mjs';

const row = (key, over = {}) => ({
  assistance_award_unique_key: key, total_obligated_amount: '1000', total_outlayed_amount: '250', award_base_action_date: '2024-10-05',
  awarding_agency_code: '069', awarding_agency_name: 'Department of Transportation', awarding_sub_agency_name: 'Federal Highway Administration',
  recipient_uei: 'ABC123', recipient_name: 'OHIO DEPT OF TRANSPORTATION', recipient_country_code: 'USA', recipient_country_name: 'UNITED STATES',
  recipient_city_name: 'COLUMBUS', recipient_state_code: 'OH', cfda_numbers_and_titles: '20.205: HIGHWAY PLANNING AND CONSTRUCTION',
  prime_award_base_transaction_description: 'PROJECT TITLE: BRIDGE :::: PROJECT DESCRIPTION: REPAIR', ...over,
});

test('USAspending rows: fiscal year, obligated vs outlays, no NIH, no names of people', () => {
  const db = openDb(':memory:');
  const save = usaspendingStore(db);
  assert.equal(save(row('A')), 1);
  assert.equal(save(row('A', { total_obligated_amount: '1500' })), 1); // baad me badli rakam: duplicate nahi
  assert.equal(save(row('B', { awarding_sub_agency_name: 'National Institutes of Health' })), 0);
  assert.equal(save(row('C', { total_obligated_amount: '0' })), 0);
  assert.equal(save(row('D', { award_base_action_date: '2012-01-01' })), 0);
  save(row('E', { recipient_name: 'REDACTED DUE TO PII', recipient_uei: '' }));
  save(row('F', { recipient_name: 'MULTIPLE RECIPIENTS', recipient_uei: '' }));

  const a = db.prepare("SELECT * FROM awards WHERE source_id = 'USA:A'").get();
  assert.deepEqual([a.donor_id, a.year, a.amount, a.outlays, a.title, a.purpose, a.category],
    ['agency-069-federal-highway-administration', 2025, 1500, 250, 'BRIDGE', 'REPAIR', 'Highway Planning and Construction']);
  assert.deepEqual(db.prepare('SELECT kind FROM recipients ORDER BY kind').all().map((r) => r.kind), ['individual', 'org', 'unitemized']);

  // Jab tak saare saal na aa jayein, agency website par nahi dikhti
  const active = () => {
    refreshStats(db);
    return db.prepare('SELECT active FROM donors').get().active;
  };
  assert.equal(active(), 0);
  db.exec("INSERT INTO meta VALUES ('usaspending_synced', '2026-12-17')");
  assert.equal(active(), 1);
});

test('when to look for changed awards', () => {
  const from = String(config.fromYear);
  const plan = (synced, full, f = from) => syncPlan({ synced, full, from: f }, new Date('2026-12-20T10:00:00Z'));
  assert.equal(plan(null, null), 'full');
  assert.equal(plan('2026-12-17', '2026-12-17'), 'skip');
  assert.equal(plan('2026-12-10', '2026-12-01'), '2026-10-26'); // 45 din peeche, der se aaye record bhi
  assert.equal(plan('2026-12-10', '2026-09-01'), 'full');
  assert.equal(plan('2026-12-17', '2026-12-17', '2015'), 'full'); // FROM_YEAR badla
});
