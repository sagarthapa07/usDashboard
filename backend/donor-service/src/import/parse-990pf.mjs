import { amount, block, blocks, flag, text } from '../xml.mjs';
import { normalise, usState } from '../names.mjs';
import { ORG_WORD } from '../recipients.mjs';

const BLANK = /^(N\/?A|NONE|NOT APPLICABLE|NO|0|-+)\.?$/i;
const value = (xml, tag) => {
  const t = text(xml, tag);
  return t && !BLANK.test(t) ? t : null;
};

function website(raw) {
  const w = (raw ?? '').trim().replace(/\s/g, '').replace(/^(https?:)\/*/i, '$1//');
  if (!/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(w)) return null;
  const url = /^https?:/i.test(w) ? w : `https://${w}`;
  return url.replace(/^(https?:\/\/[^/?#]+)/i, (host) => host.toLowerCase());
}

const orgName = (xml) => {
  const one = text(xml, 'BusinessNameLine1Txt');
  const two = text(xml, 'BusinessNameLine2Txt');
  return two && !/^(C\/?O|ATTN|%|DBA|D\/B\/A)\b|^%/i.test(two) ? `${one} ${two}` : one;
};

function grant(xml) {
  const business = orgName(block(xml, 'RecipientBusinessName'));
  const person = text(xml, 'RecipientPersonNm');
  const us = block(xml, 'RecipientUSAddress');
  const foreign = block(xml, 'RecipientForeignAddress');
  return {
    name: business || person,
    // Kai software organisation ka naam bhi "person" wale khane me daalte hain
    maybePerson: !business && !ORG_WORD.test(normalise(person)),
    city: text(us || foreign, 'CityNm'),
    state: us ? usState(text(us, 'StateAbbreviationCd')) : null,
    country: us ? 'US' : text(foreign, 'CountryCd') || null,
    purpose: value(xml, 'GrantOrContributionPurposeTxt'),
    amount: amount(xml, 'Amt') ?? 0,
  };
}

// Form 990-PF Part XIV (pehle XV): 3a = saal me diya, 3b = aage ke liye manzoor. Dono alag rakhte hain.
export function parse990pf(xml) {
  const head = block(xml, 'ReturnHeader');
  const filer = block(head, 'Filer');
  const form = block(xml, 'IRS990PF');
  const info = block(form, 'SupplementaryInformationGrp');
  const apply = block(info, 'ApplicationSubmissionInfoGrp');
  const address = block(filer, 'USAddress');

  const taxPeriod = text(head, 'TaxPeriodEndDt').slice(0, 7).replace('-', '');
  return {
    type: text(head, 'ReturnTypeCd'),
    ein: text(filer, 'EIN'),
    name: orgName(block(filer, 'BusinessName')),
    city: text(address, 'CityNm'),
    state: usState(text(address, 'StateAbbreviationCd')),
    submitted: text(head, 'ReturnTs').slice(0, 10) || null,
    taxPeriod,
    taxYear: Number(text(head, 'TaxYr')) || Number(taxPeriod.slice(0, 4)),
    website: website(text(form, 'WebsiteAddressTxt')),
    assets: amount(form, 'FMVAssetsEOYAmt'),
    preselectedOnly: flag(info, 'OnlyContriToPreselectedInd'),
    applicationInfo: value(apply, 'FormAndInfoAndMaterialsTxt'),
    applicationDeadline: value(apply, 'SubmissionDeadlinesTxt'),
    applicationLimits: value(apply, 'RestrictionsOnAwardsTxt'),
    paid: [...blocks(info, 'GrantOrContributionPdDurYrGrp')].map(grant),
    future: [...blocks(info, 'GrantOrContriApprvForFutGrp')].map(grant),
    reportedPaid: amount(info, 'TotalGrantOrContriPdDurYrAmt'),
    reportedFuture: amount(info, 'TotalGrantOrContriApprvFutAmt'),
  };
}
