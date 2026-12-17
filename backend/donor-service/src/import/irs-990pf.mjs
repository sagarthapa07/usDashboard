import { createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fromNtee, fromPurpose } from '../categories.mjs';
import { config } from '../config.mjs';
import { transaction } from '../db.mjs';
import { pool, request } from '../http.mjs';
import { niceName } from '../names.mjs';
import { isUnitemized, recipientStore } from '../recipients.mjs';
import { entries, extract, localZip, remoteZip } from '../zip.mjs';
import { parse990pf } from './parse-990pf.mjs';

const PAGE = 'https://www.irs.gov/charities-non-profits/form-990-series-downloads';
const BASE = 'https://apps.irs.gov/pub/epostcard/990/xml';

// Private foundations, sabse badi pehle (BMF foundation code 02 / 03 / 04)
function chosenFoundations(db) {
  return new Set(
    db
      .prepare(
        `SELECT ein FROM bmf WHERE foundation IN ('02', '03', '04', '2', '3', '4')
         ORDER BY assets DESC LIMIT ?`,
      )
      .all(config.foundationLimit || -1)
      .map((r) => r.ein),
  );
}

// Purane saalon ki index me XML_BATCH_ID column nahi hai, isliye column number par bharosa nahi karte
const START = /^[^,]*,[^,]*,(\d{9}),(\d{6}),/;
const END = /,990PF,\d+,(\d{18})(,|\s*$)/;

// IRS ki saal wali index se 990-PF filings ki list
async function readIndexes({ db, log, meta }, chosen) {
  const add = db.prepare('INSERT OR IGNORE INTO filings (object_id, ein, tax_period) VALUES (?, ?, ?)');
  for (let year = config.fromYear + 1; year <= new Date().getUTCFullYear(); year++) {
    const url = `${BASE}/${year}/index_${year}.csv`;
    const version = `${(await request(url, { method: 'HEAD' })).headers.get('last-modified')}|${config.foundationLimit}|${config.fromYear}`;
    if (meta.get(`irs_index_${year}`) === version) continue;

    const found = [];
    const res = await request(url, { timeout: 900_000 });
    for await (const line of createInterface({ input: Readable.fromWeb(res.body), crlfDelay: Infinity })) {
      const [, ein, period] = line.match(START) ?? [];
      const objectId = chosen.has(ein) && Number(period.slice(0, 4)) >= config.fromYear && line.match(END)?.[1];
      if (objectId) found.push([objectId, ein, period]);
    }
    transaction(db, () => found.forEach((f) => add.run(...f)));
    meta.set(`irs_index_${year}`, version);
    log(`IRS index ${year}: ${found.length} filings`);
  }
}

// Kaunsi filing kis zip me, kis jagah par hai. Index ka batch naam adhura hota hai, isliye zip ki list se.
async function locate({ db, log, meta }) {
  const waiting = db
    .prepare("SELECT object_id FROM filings WHERE status = 'pending' AND zip IS NULL")
    .all();
  // Wahi filings pichli baar bhi kisi zip me nahi thi: hafte me ek baar hi poori khoj
  const looked = JSON.parse(meta.get('irs_located') ?? '{}');
  if (!waiting.length || (looked.left === waiting.length && Date.now() - looked.at < 7 * 86_400_000)) return;
  const need = new Set(waiting.map((r) => r.object_id));
  const html = await (await request(PAGE)).text();
  const zips = [...new Set(html.match(/https:\/\/apps\.irs\.gov\/pub\/epostcard\/990\/xml\/\d{4}\/[\w.-]+\.zip/g))].filter(
    (u) => Number(u.split('/').at(-2)) > config.fromYear,
  );
  if (!zips.length) throw new Error('IRS zip links not found on the downloads page');

  const save = db.prepare(
    'UPDATE filings SET zip = ?, zip_offset = ?, zip_size = ?, full_size = ?, method = ? WHERE object_id = ?',
  );
  const scan = async (url) => {
    const hits = (await entries(await remoteZip(url)))
      .map((e) => [e, e.name.match(/(\d{18})_public\.xml$/)?.[1]])
      .filter(([, id]) => need.delete(id));
    transaction(db, () => hits.forEach(([e, id]) => save.run(url, e.offset, e.size, e.fullSize, e.method, id)));
    log(`IRS zip ${url.split('/').at(-1)}: ${hits.length} filings needed`);
  };
  await pool(zips, 4, scan);

  // Kuch zip IRS ke server par hain par page par unka link nahi hai (jaise 2022 ki 02A)
  const years = need.size ? new Set(zips.map((u) => u.split('/').at(-2))) : [];
  for (const year of years) {
    for (let month = 1; month <= 12; month++) {
      for (const part of 'ABCD') {
        const url = `${BASE}/${year}/${year}_TEOS_XML_${String(month).padStart(2, '0')}${part}.zip`;
        if (!need.size || zips.includes(url)) continue;
        const head = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(30_000) }).catch(() => null);
        if (head?.status !== 200) break; // is mahine ka agla hissa bhi nahi hoga
        await scan(url);
      }
    }
  }
  meta.set('irs_located', JSON.stringify({ left: need.size, at: Date.now() }));
  if (need.size) log(`IRS: ${need.size} filings are in the index but not yet in any zip`);
}

// Ek filing ko database me likho. Usi period ki nayi (amended) filing purani ki jagah leti hai.
export function saveFiling(db, objectId, filing) {
  const store = recipientStore(db);
  const donorId = `ein-${filing.ein}`;
  const others = db
    .prepare("SELECT object_id, submitted FROM filings WHERE ein = ? AND tax_period = ? AND status = 'done' AND object_id <> ?")
    .all(filing.ein, filing.taxPeriod, objectId);
  if (others.some((o) => `${o.submitted}${o.object_id}` > `${filing.submitted}${objectId}`)) {
    db.prepare("UPDATE filings SET status = 'superseded', submitted = ? WHERE object_id = ?").run(filing.submitted, objectId);
    return 0;
  }
  const clear = db.prepare('DELETE FROM awards WHERE object_id = ?');
  for (const o of others) {
    clear.run(o.object_id);
    db.prepare("UPDATE filings SET status = 'superseded' WHERE object_id = ?").run(o.object_id);
  }
  clear.run(objectId);

  const addAward = db.prepare(
    `INSERT INTO awards (donor_id, source_id, amount_type, amount, year, recipient_id, purpose, category, category_source, object_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const sums = { paid: 0, approved_future: 0, unitemized: 0 };
  let count = 0;

  const put = (list, type) =>
    list.forEach((g, i) => {
      if (!g.amount) return;
      const unitemized = isUnitemized(g.name);
      if (unitemized && type === 'paid') sums.unitemized += g.amount;
      else sums[type] += g.amount;
      if (g.amount < 0) return; // wapas aaya paisa: milan me ginte hain, award nahi hai

      const match = unitemized ? null : store.irsMatch(g.name, g.state);
      const recipient = unitemized
        ? store.unitemized()
        : g.maybePerson && !match
          ? store.individual(g.state, g.country)
          : store.org({ ...g, ein: match?.ein });

      const byNtee = fromNtee(match?.ntee);
      const category = byNtee ?? fromPurpose(g.purpose);
      addAward.run(
        donorId, `IRS:${objectId}:${type === 'paid' ? 'a' : 'b'}${i + 1}`, type, g.amount, filing.taxYear,
        recipient, g.purpose, category, category && (byNtee ? 'NTEE' : 'purpose'), objectId,
      );
      count++;
    });
  put(filing.paid, 'paid');
  put(filing.future, 'approved_future');

  db.prepare(
    `UPDATE filings SET status = 'done', error = NULL, submitted = ?, tax_year = ?, tax_period = ?,
       reported_paid = ?, itemized_paid = ?, unitemized_paid = ?, reported_future = ?, itemized_future = ?
     WHERE object_id = ?`,
  ).run(
    filing.submitted, filing.taxYear, filing.taxPeriod, filing.reportedPaid, sums.paid, sums.unitemized,
    filing.reportedFuture, sums.approved_future, objectId,
  );

  // Profile sabse nayi filing se
  const newest = db
    .prepare("SELECT object_id FROM filings WHERE ein = ? AND status = 'done' ORDER BY tax_period DESC, submitted DESC LIMIT 1")
    .get(filing.ein);
  const old = db.prepare('SELECT website FROM donors WHERE id = ?').get(donorId);
  if (!old || newest.object_id === objectId) {
    db.prepare(
      `INSERT INTO donors (id, source, kind, name, ein, city, state, website, assets, assets_year, amount_type,
         accepts_applications, application_info, application_deadline, application_limits, latest_date)
       VALUES (?, 'IRS_990PF', 'Private Foundation', ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, city = excluded.city, state = excluded.state,
         website = excluded.website, assets = excluded.assets, assets_year = excluded.assets_year,
         accepts_applications = excluded.accepts_applications, application_info = excluded.application_info,
         application_deadline = excluded.application_deadline, application_limits = excluded.application_limits,
         latest_date = excluded.latest_date`,
    ).run(
      donorId, niceName(filing.name), filing.ein, niceName(filing.city) || null, filing.state,
      filing.website ?? old?.website ?? null, filing.assets, filing.taxYear,
      filing.preselectedOnly ? 0 : filing.applicationInfo || filing.applicationDeadline ? 1 : null,
      filing.applicationInfo, filing.applicationDeadline, filing.applicationLimits, filing.submitted,
    );
  } else if (!old.website && filing.website) {
    db.prepare('UPDATE donors SET website = ? WHERE id = ?').run(filing.website, donorId);
  }
  return count;
}

export async function import990pf(ctx) {
  const { db, log } = ctx;
  await readIndexes(ctx, chosenFoundations(db));
  await locate(ctx);

  const byZip = Map.groupBy(
    db.prepare("SELECT * FROM filings WHERE status = 'pending' AND zip IS NOT NULL ORDER BY zip, zip_offset").all(),
    (f) => f.zip,
  );
  const failed = db.prepare("UPDATE filings SET status = 'error', error = ? WHERE object_id = ?");
  let awards = 0;
  let files = 0;

  for (const [url, filings] of byZip) {
    let zip = await remoteZip(url);
    let temp;
    // Zip ka bada hissa chahiye to ek hi baar poora download karna tez hai
    if (filings.reduce((n, f) => n + f.zip_size, 0) > zip.size / 5) {
      temp = join(dirname(config.dbFile), 'tmp', url.split('/').at(-1));
      await mkdir(dirname(temp), { recursive: true });
      log(`IRS download ${url.split('/').at(-1)} (${Math.round(zip.size / 1e6)} MB)`);
      await pipeline(Readable.fromWeb((await request(url, { timeout: 3_600_000 })).body), createWriteStream(temp));
      zip = await localZip(temp);
    }

    try {
      await pool(filings, temp ? 8 : 4, async (f) => {
        try {
          const xml = (
            await extract(zip, { offset: f.zip_offset, size: f.zip_size, fullSize: f.full_size, method: f.method })
          ).toString('utf8');
          const filing = parse990pf(xml);
          if (filing.ein !== f.ein || !filing.type.startsWith('990PF')) throw new Error(`Filing is for ${filing.ein} (${filing.type})`);
          awards += transaction(db, () => saveFiling(db, f.object_id, filing));
          files++;
        } catch (e) {
          // Network ki dikkat: pending hi rehne do, agli baar phir koshish hogi
          if (!e.status && !/fetch|timeout|abort|network/i.test(`${e.name} ${e.message}`)) failed.run(String(e.message), f.object_id);
          log(`IRS filing ${f.object_id} skipped: ${e.message}`);
        }
      });
    } finally {
      if (temp) {
        await zip.close();
        await rm(temp, { force: true });
      }
    }
    log(`IRS: ${files} filings, ${awards} awards (${url.split('/').at(-1)})`);
  }
  return awards;
}
