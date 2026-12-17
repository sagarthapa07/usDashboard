import { json } from './http.mjs';
import { niceName } from './names.mjs';

// Ek award ki poori jaankari seedhe official API se (drawer khulne par). Bada text database me save nahi karte.
const QUICK = { tries: 2, timeout: 20_000 };

export async function officialDetail(award) {
  if (award.source === 'USAspending.gov') {
    const a = await json(`https://api.usaspending.gov/api/v2/awards/${encodeURIComponent(award.officialId)}/`, null, QUICK);
    return {
      text: a.description ?? null,
      facts: [
        ['Award type', a.type_description],
        ['Award ID (FAIN)', a.fain],
        ['Total obligated', a.total_obligation, 'money'],
        ['Total outlayed', a.total_outlay, 'money'],
        ['Non-federal funding', a.non_federal_funding, 'money'],
        ['Period of performance', range(a.period_of_performance?.start_date, a.period_of_performance?.end_date)],
        ['Assistance listing', a.cfda_info?.map((c) => `${c.cfda_number} ${niceName(c.cfda_title)}`).join('; ')],
        ['Funding opportunity', a.funding_opportunity?.number],
        ['Subawards', a.subaward_count || null],
      ].filter(has),
    };
  }
  if (award.source === 'NIH RePORTER') {
    const res = await json(
      'https://api.reporter.nih.gov/v2/projects/search',
      {
        criteria: { appl_ids: [Number(award.officialId)] },
        include_fields: ['ProjectNum', 'ActivityCode', 'AbstractText', 'FundingMechanism', 'ProjectStartDate', 'ProjectEndDate', 'OpportunityNumber', 'FullStudySection'],
        limit: 1,
      },
      QUICK,
    );
    const p = res.results[0];
    if (!p) return { text: null, facts: [] };
    return {
      text: p.abstract_text?.replace(/\s+/g, ' ').trim() || null,
      facts: [
        ['Project number', p.project_num],
        ['Activity code', p.activity_code],
        ['Funding mechanism', p.funding_mechanism],
        ['Project period', range(p.project_start_date?.slice(0, 10), p.project_end_date?.slice(0, 10))],
        ['Funding opportunity', p.opportunity_number],
      ].filter(has),
    };
  }
  return { text: null, facts: [] };
}

const has = ([, value]) => value !== null && value !== undefined && value !== '';
const range = (a, b) => (a || b ? `${a ?? '?'} to ${b ?? '?'}` : null);
