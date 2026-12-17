import { GRANTS_GOV_CODES } from '../agency-sites.mjs';
import { GRANTS_GOV } from '../categories.mjs';
import { config } from '../config.mjs';
import { transaction } from '../db.mjs';
import { json, pool } from '../http.mjs';
import { normalise } from '../names.mjs';

// Official Grants.gov, bina key ke
const SEARCH2 = 'https://api.grants.gov/v1/api/search2';
// Naya Simpler.Grants.gov, free key chahiye (.env me SIMPLER_GRANTS_API_KEY)
const SIMPLER = 'https://api.simpler.grants.gov/v1/opportunities/search';

const search2 = async (body) => {
  const res = await json(SEARCH2, body);
  if (res.errorcode !== 0) throw new Error(`Grants.gov: ${res.msg}`);
  return res.data;
};

/* Federal agencies ke "Areas of Interest": unhone Grants.gov par jitne mauke nikale unki official categories */
export async function importInterests({ db, log }) {
  const all = await search2({ rows: 1, oppStatuses: 'forecasted|posted|closed|archived' });
  const codes = new Map();
  for (const a of all.agencies) {
    for (const o of [a, ...(a.subAgencyOptions ?? [])]) codes.set(normalise(o.label), o.value);
  }

  const donors = db.prepare("SELECT id, name FROM donors WHERE source = 'USASPENDING'").all();
  const setCode = db.prepare('UPDATE donors SET grants_gov_code = ? WHERE id = ?');
  const clear = db.prepare('DELETE FROM donor_areas WHERE donor_id = ?');
  const add = db.prepare('INSERT INTO donor_areas VALUES (?, ?, ?)');
  let matched = 0;

  await pool(donors, 2, async (d) => {
    const name = normalise(d.name);
    const code = GRANTS_GOV_CODES[d.name] ?? codes.get(name) ?? codes.get(name.replace(/^(US|UNITED STATES) /, ''));
    if (!code) return;
    const data = await search2({ rows: 1, agencies: code, oppStatuses: 'forecasted|posted|closed|archived' });
    const weight = new Map();
    for (const c of data.fundingCategories ?? []) {
      const area = GRANTS_GOV[c.value];
      if (area) weight.set(area, (weight.get(area) ?? 0) + c.count);
    }
    transaction(db, () => {
      setCode.run(code, d.id);
      clear.run(d.id);
      for (const [area, n] of weight) add.run(d.id, area, n);
    });
    matched++;
  });

  // NIH ke sabhi institutes ka kaam medical research hai (Grants.gov par unka ek hi code hai)
  transaction(db, () => {
    for (const { id } of db.prepare("SELECT id FROM donors WHERE source = 'NIH_REPORTER'").all()) {
      setCode.run('HHS-NIH11', id);
      clear.run(id);
      add.run(id, 'Medical Research', 2);
      add.run(id, 'Health', 1);
    }
  });
  log(`Grants.gov: ${matched} of ${donors.length} agencies matched`);
  return matched;
}

/* Abhi khule hue grants (API live maangti hai, 6 ghante cache) */
export async function openOpportunities(code) {
  if (config.simplerKey) {
    const res = await json(
      SIMPLER,
      {
        filters: { agency_code: { one_of: [code] }, opportunity_status: { one_of: ['posted', 'forecasted'] } },
        pagination: { page_offset: 1, page_size: 10, sort_order: [{ order_by: 'post_date', sort_direction: 'descending' }] },
      },
      { headers: { 'X-API-Key': config.simplerKey }, tries: 2, timeout: 20_000 },
    );
    return {
      total: res.pagination_info?.total_records ?? res.data.length,
      items: res.data.map((o) => ({
        number: o.opportunity_number, title: o.opportunity_title, status: o.opportunity_status,
        posted: o.summary?.post_date ?? null, closes: o.summary?.close_date ?? null,
        url: `https://simpler.grants.gov/opportunity/${o.opportunity_id}`,
      })),
    };
  }

  const iso = (d) => (d ? d.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$1-$2') : null);
  const data = await search2({ rows: 10, agencies: code, oppStatuses: 'forecasted|posted', sortBy: 'openDate|desc' });
  return {
    total: data.hitCount,
    items: data.oppHits.map((o) => ({
      number: o.number, title: o.title, status: o.oppStatus, posted: iso(o.openDate), closes: iso(o.closeDate),
      url: `https://www.grants.gov/search-results-detail/${o.id}`,
    })),
  };
}
