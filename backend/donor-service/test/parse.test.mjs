import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { Readable } from 'node:stream';
import { csvRows } from '../src/csv.mjs';
import { firstProgram, splitDescription } from '../src/import/usaspending.mjs';
import { inflate64 } from '../src/inflate64.mjs';
import { niceName, normalise } from '../src/names.mjs';
import { isUnitemized, realName } from '../src/recipients.mjs';
import { parse990pf } from '../src/import/parse-990pf.mjs';
import { filingXml } from './fixture.mjs';

test('990-PF: paid and approved-for-future grants stay separate', () => {
  const f = parse990pf(filingXml());
  assert.equal(f.ein, '123456789');
  assert.equal(f.name, 'TEST FOUNDATION');
  assert.equal(f.taxYear, 2024);
  assert.equal(f.taxPeriod, '202412');
  assert.equal(f.website, 'https://test.org');
  assert.equal(f.preselectedOnly, false);
  assert.equal(f.applicationLimits, 'ARTS & EDUCATION ONLY');
  assert.equal(f.paid.length, 5);
  assert.equal(f.future.length, 1);
  assert.deepEqual(f.paid[0], {
    name: 'HARBOR YOUTH ALLIANCE INC', maybePerson: false, city: 'BOSTON', state: 'MA', country: 'US',
    purpose: 'AFTER-SCHOOL PROGRAM', amount: 1000,
  });
  assert.equal(f.paid[1].maybePerson, true); // JANE DOE
  assert.equal(f.paid[2].maybePerson, false); // organisation "person" ke khane me
  assert.equal(f.paid[4].country, 'CA');
  assert.equal(f.paid[4].state, null);
});

test('Deflate64 reader gives back the same bytes', () => {
  const text = Buffer.from(Array.from({ length: 20_000 }, (_, i) => `${(i * i * 31) % 99_991} grant `).join(''));
  for (const level of [0, 1, 9]) assert.ok(inflate64(deflateRawSync(text, { level }), text.length).equals(text));
  assert.throws(() => inflate64(deflateRawSync(text).subarray(0, 500), text.length));
});

test('names', () => {
  assert.equal(normalise('The Ford Foundation, Inc.'), normalise('FORD FOUNDATION'));
  assert.equal(niceName('W.K. KELLOGG FOUNDATION OF THE USA'), 'W.K. Kellogg Foundation of the USA');
  assert.equal(niceName('Already Mixed'), 'Already Mixed');
  for (const n of ['SEE ATTACHED', 'See Statement 12', 'VARIOUS', 'SEE ATTACHED SCHEDULE OF GRANTS', '', 'Statement 26', 'Various - Stock (See Statement)', 'Total Grants Paid - See Attachment',
    'Attachment 16', 'Schedule Available Upon Request', 'Various Qualified Charities - See Attachment 7', 'Eligible Patients (See Schedule #2)', 'Full Schedule Kept on File']) assert.ok(isUnitemized(n), n);
  for (const n of ['SEATTLE ART MUSEUM', 'UNITED WAY', 'LISTEN INC', 'SEED SAVERS', 'Fidelity Charitable Fund - See Attachment A', 'STATEMENT ARTS COLLECTIVE', 'Statement Arts Inc', 'The 74', '68 Inc', 'Exhibit 3000', 'Multiple Sclerosis Society', 'Exhibit J Inc', 'SCHEDULE ONE FOUNDATION FOR YOUTH',
    'PERFORMING ARTS DETAILS INC', 'TOTAL HEALTH CLINIC', 'GRANTS PASS SCHOOL']) assert.ok(!isUnitemized(n), n);
});

test('name before "see attachment" is kept', () => {
  assert.equal(realName('Fidelity Charitable Fund - See Attachment A'), 'Fidelity Charitable Fund');
  assert.equal(realName('Pershing Square'), 'Pershing Square');
});

test('USAspending description with a title inside', () => {
  assert.deepEqual(splitDescription('PROJECT TITLE: BRIDGE WORK :::: PROJECT DESCRIPTION: REPAIR OF I-90'), {
    title: 'BRIDGE WORK', purpose: 'REPAIR OF I-90',
  });
  assert.deepEqual(splitDescription('A PLAIN DESCRIPTION'), { title: null, purpose: 'A PLAIN DESCRIPTION' });
});

test('CSV reader: quotes, commas, new lines, and any chunk size', async () => {
  const text = 'a,b,c\r\n"x, ""y""",,"two\nlines"\r\n1,"",3';
  for (const size of [1, 2, 3, 7, 100]) {
    const chunks = text.match(new RegExp(`[^]{1,${size}}`, 'g'));
    const rows = [];
    for await (const r of csvRows(Readable.from(chunks, { objectMode: false }))) rows.push(r);
    assert.deepEqual(rows, [['a', 'b', 'c'], ['x, "y"', '', 'two\nlines'], ['1', '', '3']], `chunk ${size}`);
  }
});

test('assistance listing', () => {
  assert.equal(firstProgram('45.024: PROMOTION OF THE ARTS GRANTS; 45.025: OTHER'), 'Promotion of the Arts Grants');
  assert.equal(firstProgram(''), null);
});
