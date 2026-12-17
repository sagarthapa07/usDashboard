import { niceName, normalise, normKey } from './names.mjs';

// Recipient ek hi baar banta hai. Pehchan: UEI > EIN > naam + state
export function recipientStore(db) {
  const find = db.prepare('SELECT id FROM recipients WHERE key = ?');
  const add = db.prepare(
    `INSERT INTO recipients (key, norm, kind, name, city, state, country, ein, uei)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  // Naam + state se sirf tab EIN maano jab IRS list me bilkul ek hi organisation mile
  const lookup = db.prepare('SELECT ein, ntee FROM bmf WHERE norm = ? LIMIT 2');

  const save = (key, values) => find.get(key)?.id ?? Number(add.run(key, ...values).lastInsertRowid);

  return {
    irsMatch(name, state) {
      if (!state) return null;
      const rows = lookup.all(normKey(name, state));
      return rows.length === 1 ? rows[0] : null;
    },

    org({ name: raw, city, state, country, ein, uei }) {
      const name = realName(raw);
      const norm = normKey(name, state);
      const key = uei ? `uei:${uei}` : ein ? `ein:${ein}` : `name:${norm}${state ? '' : `|${country ?? ''}`}`;
      return save(key, [norm, 'org', niceName(name), niceName(city) || null, state, country || null, ein ?? null, uei ?? null]);
    },

    // Vyakti ka naam aur shehar save nahi karte, sirf state
    individual: (state, country) =>
      save(`person:${state ?? country ?? '-'}`, [`PERSON|${state ?? '-'}`, 'individual', 'Individual recipient (name withheld)', null, state, country || null, null, null]),

    // Filing me "See attached" likha hai: kise mila ye data me nahi hai
    unitemized: () =>
      save('unitemized', ['UNITEMIZED|-', 'unitemized', 'Recipients not itemized in the filing', null, null, null, null, null]),
  };
}

export const ORG_WORD =
  /\b(FOUNDATION|FDN|FUND|TRUST|UNIVERSITY|UNIV|COLLEGE|SCHOOLS?|ACADEMY|INSTITUTE|CHURCH|MINISTR\w+|TEMPLE|SYNAGOGUE|DIOCESE|PARISH|CENTERS?|CENTRE|CTR|HOSPITALS?|CLINIC|HEALTH|MUSEUM|LIBRARY|SOCIETY|ASSOCIATION|ASSN|ASSOC|COUNCIL|COMMITTEE|LEAGUE|CLUBS?|SERVICES?|PROJECT|PROGRAM|ALLIANCE|COALITION|NETWORK|INITIATIVE|PARTNERSHIP|PARTNERS|ORGANI[SZ]ATION|CITY|COUNTY|DEPARTMENT|DEPT|DISTRICT|INC|INCORPORATED|LLC|CORP\w*|THEAT\w+|ORCHESTRA|SYMPHONY|OPERA|BALLET|ARTS|YMCA|YWCA|HABITAT|SALVATION|RED CROSS|UNITED WAY|HOSPICE|SHELTER|FOOD BANK|RESCUE|HUMANE|CONSERVANCY|CAMP|SCOUTS|INTERNATIONAL|NATIONAL|AMERICAN?|COMMUNITY|FRIENDS OF|HOUSE|HOME|MISSION|RESEARCH|EDUCATION\w*|FELLOWSHIP|OF THE|FOR THE)\b/;

/* 990-PF me kabhi naam ki jagah "See attached schedule", "Statement 26", "Various charities" likha hota hai.
   Wo recipient nahi hai. Par "Fidelity Charitable Fund - see attachment A" me asli naam aage hai. */
const POINTER =
  /\b(SEE|REFER|PER)\b.*\b(ATTACH\w*|SCHED\w*|STATEMENTS?|STMTS?|STMNT|LIST\w*|DETAILS?|EXHIBIT|ADDENDUM|APPENDIX)\b.*$/;
const VAGUE =
  /^(VARIOUS|MULTIPLE|NUMEROUS|TOTALS?|GRANTS?|CONTRIBUTIONS?|DONATIONS?|SCHEDULES?|STATEMENTS?|STMT|ATTACH\w*|EXHIBIT|LIST\w*|DETAILS?|ELIGIBLE|FULL|FOUNDATION$|NONE$|N A$|NA$|\d)/;

export function isUnitemized(name) {
  const n = normalise(name);
  const rest = n.replace(POINTER, '').trim();
  if (rest !== n) return !ORG_WORD.test(rest) || VAGUE.test(rest);
  if (/\b(INC|LLC|CORP|LTD)\b/i.test(name)) return false;
  if (!n || /\b(UPON REQUEST|KEPT ON FILE|ATTACHED (LIST|SCHEDULE|STATEMENT|DETAIL)\w*)\b/.test(n)) return true;
  // "Statement 26", "Attachment 16 A" (par "Statement Arts Inc" aur Detroit ka "Exhibit 3000" asli naam hain)
  if (/^(STATEMENT|STMT|ATTACHMENT|ATTACHED|SCHEDULE|EXHIBIT)( (\d{1,2}|\w)){0,3}[A-Z]?$/.test(n)) return true;
  if (/^(VARIOUS|NUMEROUS)\b|^MULTIPLE( (RECIPIENT|CHARIT|ORGANI|DONEE|GRANT|AWARD|ENTIT|AGENC|INDIVIDUAL|PATIENT|STUDENT)|$)/.test(n)) return !/\b(FOUNDATION|FUND|TRUST)$/.test(n);
  return /^(TOTALS?( GRANTS?| CONTRIBUTIONS?)?( PAID)?|NONE|N A|NA)$/.test(n) || /^\W*\d+\W*$/.test(name);
}

// "Fidelity Charitable Fund - See Attachment A" -> "Fidelity Charitable Fund"
export const realName = (name) => name.replace(/\s*[-–,(]*\s*\b(see|refer|per)\b[^]*\b(attach|sched|statement|stmt|list|detail|exhibit)[^]*$/i, '') || name;
