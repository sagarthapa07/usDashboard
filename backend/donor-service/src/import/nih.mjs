import { setTimeout as sleep } from 'node:timers/promises';
import { AGENCY_SITES } from '../agency-sites.mjs';
import { config, fiscalYear } from '../config.mjs';
import { transaction } from '../db.mjs';
import { json, pool } from '../http.mjs';
import { niceName, usState } from '../names.mjs';
import { recipientStore } from '../recipients.mjs';

const API = 'https://api.reporter.nih.gov/v2/projects/search';
const INSTITUTES =
  'NCI NEI NHLBI NHGRI NIA NIAAA NIAID NIAMS NIBIB NICHD NIDCD NIDCR NIDDK NIDA NIEHS NIGMS NIMH NIMHD NINDS NINR NLM FIC NCCIH NCATS OD'.split(' ');
// RePORTER ke chhote naam -> poore naam
const MECHANISMS = {
  'Non-SBIR/STTR': 'Research Project Grants',
  'SBIR/STTR': 'Small Business Research (SBIR/STTR)',
};
const LIMIT = 500;
const MAX_OFFSET = 14_999; // NIH ki had

// NIH ka niyam: ek second me ek hi nayi request. Jawab 3-5 second me aata hai, isliye kuch ek saath chalte hain.
let next = 0;
const turn = () => {
  const at = Math.max(Date.now(), next);
  next = at + 1000;
  return sleep(at - Date.now());
};

export async function importNih({ db, log, meta }) {
  const store = recipientStore(db);
  const addDonor = db.prepare(
    `INSERT INTO donors (id, source, kind, name, agency_code, abbreviation, parent_name, website, amount_type)
     VALUES (?, 'NIH_REPORTER', 'NIH Institute', ?, ?, ?, 'National Institutes of Health', ?, 'awarded')
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, website = excluded.website`,
  );
  const addAward = db.prepare(
    `INSERT INTO awards (donor_id, source_id, amount_type, amount, year, award_date, start_date, end_date,
       recipient_id, title, category, category_source)
     VALUES (?, ?, 'awarded', ?, ?, ?, ?, ?, ?, ?, ?, 'mechanism')
     ON CONFLICT (source_id) DO UPDATE SET amount = excluded.amount, award_date = excluded.award_date,
       start_date = excluded.start_date, end_date = excluded.end_date, title = excluded.title`,
  );

  // Purane saal nahi badalte: pehli baar ke baad sirf pichla aur ye saal
  const thisYear = fiscalYear();
  const from = meta.get('nih_from') === String(config.fromYear) ? thisYear - 1 : config.fromYear;
  let saved = 0;

  const jobs = INSTITUTES.flatMap((ic) =>
    Array.from({ length: thisYear - from + 1 }, (_, i) => ({ ic, year: from + i })),
  );
  let done = 0;

  await pool(jobs, 5, async ({ ic, year }) => {
    for (let offset = 0, total = 1; offset < total; offset += LIMIT) {
      if (offset > MAX_OFFSET) throw new Error(`NIH ${ic} ${year}: ${total} records, limit is ${MAX_OFFSET}`);
      await turn();
      const res = await json(API, {
        criteria: { fiscal_years: [year], agencies: [ic], is_agency_admin: true, is_agency_funding: false, exclude_subprojects: true },
        include_fields: [
          'ApplId', 'FiscalYear', 'Organization', 'AwardAmount', 'ProjectTitle', 'ActivityCode', 'AwardNoticeDate',
          'ProjectStartDate', 'ProjectEndDate', 'AgencyIcAdmin', 'FundingMechanism',
        ],
        offset, limit: LIMIT, sort_field: 'appl_id', sort_order: 'asc',
      });
      total = res.meta.total;

      transaction(db, () => {
        for (const r of res.results) {
          const admin = r.agency_ic_admin;
          const org = r.organization;
          // NIH ke andar ki research (intramural), contracts aur vibhaagon ke aapsi samjhaute grant nahi hote
          if (admin?.abbreviation !== ic || !(r.award_amount > 0) || !org?.org_name) continue;
          if (/intramural|contract|interagency/i.test(r.funding_mechanism ?? '') || /^[NZ]/.test(r.activity_code ?? '')) continue;

          const id = `nih-${ic.toLowerCase()}`;
          addDonor.run(id, admin.name, admin.code, ic, AGENCY_SITES[ic] ?? null);
          const us = org.org_country === 'UNITED STATES';
          const recipient = store.org({
            name: org.org_name, city: org.org_city, state: us ? usState(org.org_state) : null,
            country: us ? 'US' : niceName(org.org_country), uei: org.primary_uei || org.org_ueis?.[0] || null,
          });
          const date = (v) => v?.slice(0, 10) ?? null;
          addAward.run(
            id, `NIH:${r.appl_id}`, r.award_amount, r.fiscal_year, date(r.award_notice_date), date(r.project_start_date),
            date(r.project_end_date), recipient, r.project_title?.trim() || null, MECHANISMS[r.funding_mechanism] ?? r.funding_mechanism ?? null,
          );
          saved++;
        }
      });
    }
    if (++done % 10 === 0) log(`NIH: ${done}/${jobs.length} institute-years, ${saved} awards`);
  });
  meta.set('nih_from', String(config.fromYear));
  return saved;
}
