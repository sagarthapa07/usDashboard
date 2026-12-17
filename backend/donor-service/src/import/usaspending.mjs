import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { createInflateRaw } from 'node:zlib';
import { AGENCY_SITES } from '../agency-sites.mjs';
import { config, fiscalYear } from '../config.mjs';
import { csvRows } from '../csv.mjs';
import { transaction } from '../db.mjs';
import { json, pool, request } from '../http.mjs';
import { niceName, usState } from '../names.mjs';
import { isUnitemized, recipientStore } from '../recipients.mjs';
import { entries, localZip } from '../zip.mjs';

/* USAspending ki search API se hazaron page maangne par wo server ko kuch der ke liye block kar deti hai (403).
   Isliye unka official "Award Download" use karte hain: har saal ki ek request, wo file banate hain, hum utaar lete hain. */
const API = 'https://api.usaspending.gov/api/v2';
const GRANTS = ['02', '03', '04', '05']; // block, formula, project grants, cooperative agreements
const ROW_LIMIT = 500_000; // ek file ki had

// Sirf yahi columns maangte hain: file chhoti aur jaldi banti hai
const COLUMNS = [
  'assistance_award_unique_key', 'total_obligated_amount', 'total_outlayed_amount', 'award_base_action_date',
  'awarding_agency_code', 'awarding_agency_name', 'awarding_sub_agency_name', 'recipient_uei', 'recipient_name',
  'recipient_country_code', 'recipient_country_name', 'recipient_city_name', 'recipient_state_code',
  'cfda_numbers_and_titles', 'prime_award_base_transaction_description', 'period_of_performance_start_date',
  'period_of_performance_current_end_date',
];

const day = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => day(new Date(Date.parse(s) + n * 86_400_000));

// Kuch agencies description me hi "PROJECT TITLE: ... :::: PROJECT DESCRIPTION: ..." likhti hain
export function splitDescription(raw) {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^PROJECT TITLE:\s*(.*?)\s*(?:::::|;|\|)?\s*(?:PROJECT )?DESCRIPTION:\s*(.*)$/i);
  if (!m) return { title: null, purpose: s || null };
  return { title: m[1] || null, purpose: m[2] || m[1] || null };
}

// "45.024: PROMOTION OF THE ARTS...; 45.025: ..." -> pehla program
export const firstProgram = (raw) => niceName(String(raw ?? '').match(/^\s*\d\d\.\w+\s*:?\s*([^;]+)/)?.[1]) || null;

const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function download(period, log) {
  const job = await json(`${API}/download/awards/`, {
    columns: COLUMNS,
    filters: { award_type_codes: GRANTS, time_period: [period] },
    file_format: 'csv',
  });
  log(`USAspending ${period.start_date}: file requested (${job.file_name}), this can take 10-30 minutes`);
  let state;
  for (let i = 0; i < 360; i++) {
    await sleep(20_000);
    state = await json(`${API}/download/status?file_name=${encodeURIComponent(job.file_name)}`);
    if (state.status === 'finished') break;
    if (state.status === 'failed') throw new Error(`USAspending could not make the file: ${state.message}`);
  }
  if (state.status !== 'finished') throw new Error('USAspending file was not ready in two hours');

  const file = join(dirname(config.dbFile), 'tmp', job.file_name);
  await mkdir(dirname(file), { recursive: true });
  const url = new URL(state.file_url || job.file_url, 'https://files.usaspending.gov').href;
  await pipeline(Readable.fromWeb((await request(url, { timeout: 3_600_000 })).body), createWriteStream(file));
  return file;
}

// Zip ke andar ki "Assistance ... Prime Award" CSV, ek-ek row
async function* records(file) {
  const zip = await localZip(file);
  try {
    for (const e of await entries(zip)) {
      if (!/assistance/i.test(e.name) || /sub-?award/i.test(e.name) || !e.name.endsWith('.csv')) continue;
      const head = await zip.read(e.offset, 30);
      const start = e.offset + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
      const raw = createReadStream(file, { start, end: start + e.size - 1 });
      let columns;
      for await (const row of csvRows(e.method === 8 ? raw.pipe(createInflateRaw()) : raw)) {
        if (columns) yield Object.fromEntries(columns.map((name, i) => [name, row[i]]));
        else {
          columns = row.map((c) => c.replace(/^﻿/, ''));
          const missing = COLUMNS.filter((c) => !columns.includes(c));
          if (missing.length) throw new Error(`USAspending file has changed, missing: ${missing.join(', ')}`);
        }
      }
    }
  } finally {
    await zip.close();
  }
}

export function usaspendingStore(db) {
  const store = recipientStore(db);
  const donors = new Map();
  const addDonor = db.prepare(
    `INSERT INTO donors (id, source, kind, name, agency_code, parent_name, website, amount_type)
     VALUES (?, 'USASPENDING', 'Federal Agency', ?, ?, ?, ?, 'obligated') ON CONFLICT (id) DO NOTHING`,
  );
  const addAward = db.prepare(
    `INSERT INTO awards (donor_id, source_id, amount_type, amount, outlays, year, award_date, start_date, end_date,
       recipient_id, title, purpose, category, category_source)
     VALUES (?, ?, 'obligated', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (source_id) DO UPDATE SET amount = excluded.amount, outlays = excluded.outlays,
       end_date = excluded.end_date, recipient_id = excluded.recipient_id, title = excluded.title,
       purpose = excluded.purpose, category = excluded.category`,
  );
  const drop = db.prepare('DELETE FROM awards WHERE source_id = ?');

  return function save(r) {
    const top = r.awarding_agency_name;
    const sub = r.awarding_sub_agency_name || top;
    // NIH ka data NIH RePORTER se aata hai (institute ke hisaab se), yahan se lene par do baar gina jata
    if (sub === 'National Institutes of Health' || !top) return 0;
    const date = r.award_base_action_date;
    const year = date && fiscalYear(new Date(date));
    if (!(year >= config.fromYear)) return 0;

    const sourceId = `USA:${r.assistance_award_unique_key}`;
    const amount = Number(r.total_obligated_amount);
    if (!(amount > 0)) {
      drop.run(sourceId); // poori rakam wapas li ja chuki hai
      return 0;
    }

    const own = sub === top;
    const id = `agency-${r.awarding_agency_code}${own ? '' : `-${slug(sub)}`}`;
    if (!donors.has(id)) {
      addDonor.run(id, sub, r.awarding_agency_code, own ? null : top, AGENCY_SITES[sub] ?? null);
      donors.set(id, true);
    }

    const name = r.recipient_name;
    const isUs = r.recipient_country_code === 'USA';
    const state = isUs ? usState(r.recipient_state_code) : null;
    const country = isUs ? 'US' : niceName(r.recipient_country_name) || null;
    const recipient =
      isUnitemized(name) ? store.unitemized()
      : /REDACTED DUE TO PII/i.test(name) ? store.individual(state, country)
      : store.org({ name, city: r.recipient_city_name, state, country, uei: r.recipient_uei || null });
    const { title, purpose } = splitDescription(r.prime_award_base_transaction_description);
    const program = firstProgram(r.cfda_numbers_and_titles);
    const outlays = r.total_outlayed_amount;
    addAward.run(
      id, sourceId, amount, outlays === undefined || outlays === '' ? null : Number(outlays), year, date,
      r.period_of_performance_start_date || null, r.period_of_performance_current_end_date || null,
      recipient, title, purpose, program, program && 'program',
    );
    return 1;
  };
}

async function importPeriod({ db, log }, period) {
  const filters = { award_type_codes: GRANTS, time_period: [period] };
  const { results } = await json(`${API}/search/spending_by_award_count/`, { spending_level: 'awards', filters });
  const expected = results.grants;
  if (!expected) return 0;
  if (expected >= ROW_LIMIT) throw new Error(`USAspending ${period.start_date}: ${expected} grants, one file holds ${ROW_LIMIT}`);

  const file = await download(period, log);
  const save = usaspendingStore(db);
  let saved = 0;
  let read = 0;
  let batch = [];
  const flush = () => {
    transaction(db, () => batch.forEach((r) => (saved += save(r))));
    batch = [];
  };
  try {
    for await (const r of records(file)) {
      read++;
      if (batch.push(r) >= 2000) flush();
    }
    flush();
    // File adhuri aayi ho to saal "poora" nahi maana jata
    if (read < expected * 0.99) throw new Error(`USAspending ${period.start_date}: ${read} rows, expected ${expected}`);
    log(`USAspending ${period.start_date}: ${read} rows (official count ${expected})`);
  } finally {
    await rm(file, { force: true });
  }
  return saved;
}

// Bade department ki website, mission aur chhota naam. Har agency ka ek hi baar, dheere-dheere.
async function describeAgencies(db) {
  const site = db.prepare("UPDATE donors SET website = ? WHERE source = 'USASPENDING' AND name = ? AND parent_name IS NOT NULL");
  for (const [name, url] of Object.entries(AGENCY_SITES)) site.run(url, name);

  const rows = db.prepare(
    "SELECT id, agency_code FROM donors WHERE source = 'USASPENDING' AND parent_name IS NULL AND mission IS NULL AND abbreviation IS NULL",
  ).all();
  const save = db.prepare('UPDATE donors SET website = ?, mission = ?, abbreviation = ? WHERE id = ?');
  for (const { id, agency_code: code } of rows) {
    const a = await json(`${API}/agency/${code}/`, null, { tries: 2 }).catch(() => null);
    if (a) save.run(a.website || null, a.mission || null, a.abbreviation || '', id);
    await sleep(1000);
  }
}

/* Agencies apna data hafton baad bhejti hain, isliye sirf "kal se aaj tak" dekhne par record chhoot jate.
   - 'full'   : pehli baar, aur phir har 90 din me, saare saal
   - 'skip'   : pichle 7 din me ho chuka
   - tareekh  : is din ke baad badle hue awards (pichle sync se 45 din peeche tak) */
export function syncPlan({ synced, full, from }, now = new Date()) {
  const age = (d) => (now - Date.parse(d)) / 86_400_000;
  if (!synced || from !== String(config.fromYear) || age(full ?? synced) > 90) return 'full';
  return age(synced) < 7 ? 'skip' : addDays(synced, -45);
}

export async function importUsaspending(ctx) {
  const { db, log, meta } = ctx;
  const today = day(new Date());
  const plan = syncPlan({ synced: meta.get('usaspending_synced'), full: meta.get('usaspending_full'), from: meta.get('usaspending_from') });
  if (plan === 'skip') {
    log('USAspending: checked less than 7 days ago');
    return 0;
  }
  let saved = 0;

  try {
    if (plan === 'full') {
      // Ek-ek saal. Beech me ruk jaye to agli baar baaki saal se aage.
      const years = Array.from({ length: fiscalYear() - config.fromYear + 1 }, (_, i) => config.fromYear + i).filter((fy) => {
        const done = meta.get(`usaspending_fy_${fy}`);
        return !done || Date.now() - Date.parse(done) > 20 * 86_400_000;
      });
      await pool(years, 2, async (fy) => {
        const end = `${fy}-09-30`;
        const added = await importPeriod(ctx, {
          start_date: `${fy - 1}-10-01`, end_date: end < today ? end : today, date_type: 'new_awards_only',
        });
        saved += added;
        meta.set(`usaspending_fy_${fy}`, today);
        log(`USAspending FY${fy} done, ${saved} awards`);
      });
      meta.set('usaspending_from', String(config.fromYear));
      meta.set('usaspending_full', today);
    } else {
      // Baad me sirf wahi awards jo pichle sync ke baad jude ya badle
      saved = await importPeriod(ctx, { start_date: plan, end_date: today, date_type: 'last_modified_date' });
    }
    await describeAgencies(db);
  } catch (e) {
    if (e.status === 403 || e.status === 429)
      throw new Error('USAspending has blocked this server for now (too many requests). Saved data is safe; the next sync continues from here.', { cause: e });
    throw e;
  }
  meta.set('usaspending_synced', today);
  return saved;
}
