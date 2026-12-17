/* Teen official vargikaran (NTEE, Grants.gov, aur 990-PF me likha purpose) ko website ke
   "Areas of Interest" se jodna. Har award ke saath ye bhi save hota hai ki category kahan se aayi. */

// IRS NTEE code ka pehla akshar
const NTEE = {
  A: 'Arts & Culture', B: 'Education', C: 'Environment', D: 'Animals & Wildlife', E: 'Health',
  F: 'Mental Health', G: 'Health', H: 'Medical Research', I: 'Law & Justice', J: 'Employment & Training',
  K: 'Agriculture & Food', L: 'Housing', M: 'Disaster & Public Safety', N: 'Sports & Recreation',
  O: 'Youth', P: 'Human Services', Q: 'International Affairs', R: 'Civil & Human Rights',
  S: 'Community Development', U: 'Science & Technology', V: 'Social Science', W: 'Public Affairs', X: 'Religion',
};
// T (Philanthropy), Y (Mutual benefit), Z (Unknown) se pata nahi chalta ki paisa kis kaam ka tha

export const fromNtee = (code) => NTEE[String(code ?? '').trim()[0]?.toUpperCase()] ?? null;

// Grants.gov ki "Category of Funding Activity"
export const GRANTS_GOV = {
  AG: 'Agriculture & Food', AR: 'Arts & Culture', BC: 'Business & Commerce', CD: 'Community Development',
  CP: 'Consumer Protection', DPR: 'Disaster & Public Safety', ED: 'Education', ELT: 'Employment & Training',
  EN: 'Energy', EIC: 'Energy', ENV: 'Environment', FN: 'Agriculture & Food', HL: 'Health', HO: 'Housing',
  HU: 'Arts & Culture', ISS: 'Human Services', LJL: 'Law & Justice', NR: 'Environment',
  RD: 'Community Development', ST: 'Science & Technology', T: 'Transportation', RT: 'Sports & Recreation',
};

// Recipient IRS list me na mile to 990-PF me foundation ka likha purpose. Upar wala niyam pehle.
const PURPOSE = [
  [/\b(medical|cancer|disease|clinical|biomedical) (research|study|studies)\b/i, 'Medical Research'],
  [/\b(mental health|behavioral health|addiction|substance (abuse|use)|suicide)\b/i, 'Mental Health'],
  [/\b(scholarships?|schools?|education(al)?|universit(y|ies)|colleges?|students?|tuition|literacy|library|academic|teachers?)\b/i, 'Education'],
  [/\b(arts?|museums?|theat(er|re)|music(al)?|symphony|orchestra|opera|ballet|dance|cultur(e|al)|humanities|historical|historic preservation)\b/i, 'Arts & Culture'],
  [/\b(animals?|wildlife|humane society|veterinary|zoo)\b/i, 'Animals & Wildlife'],
  [/\b(environment(al)?|conservation|climate|land trust|rivers?|oceans?|forests?|parks?)\b/i, 'Environment'],
  [/\b(health|healthcare|hospitals?|medical|hospice|clinic|nursing|cancer|disease|diabetes|heart)\b/i, 'Health'],
  [/\b(food|hunger|nutrition|agricultur(e|al)|farm(s|ing)?|meals?)\b/i, 'Agriculture & Food'],
  [/\b(housing|homeless(ness)?|shelter|habitat)\b/i, 'Housing'],
  [/\b(youth|child(ren)?|boys|girls|after[- ]school|camp)\b/i, 'Youth'],
  [/\b(church|religio(n|us)|ministr(y|ies)|missions?|jewish|christian|catholic|faith|synagogue|parish|diocese)\b/i, 'Religion'],
  [/\b(disaster|emergency relief|fire department|public safety)\b/i, 'Disaster & Public Safety'],
  [/\b(job training|workforce|employment)\b/i, 'Employment & Training'],
  [/\b(human rights|civil rights|equity|racial justice)\b/i, 'Civil & Human Rights'],
  [/\b(legal (aid|services)|criminal justice)\b/i, 'Law & Justice'],
  [/\b(sports?|athletics?|recreation)\b/i, 'Sports & Recreation'],
  [/\b(science|technology|engineering|stem)\b/i, 'Science & Technology'],
  [/\b(human services|social services|poverty|famil(y|ies)|seniors?|elderly|disabilit(y|ies)|veterans)\b/i, 'Human Services'],
  [/\b(community|civic|neighborhood|economic development)\b/i, 'Community Development'],
  [/\b(international|global|overseas)\b/i, 'International Affairs'],
];

export const fromPurpose = (purpose) => PURPOSE.find(([re]) => re.test(purpose ?? ''))?.[1] ?? null;
