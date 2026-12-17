// Naam saaf karna aur milana

const SMALL = new Set(['of', 'the', 'and', 'for', 'in', 'at', 'on', 'to', 'by', 'a', 'an', 'de', 'la', 'del', 'or']);
const KEEP = new Set(
  'USA US UK UT CWRU JE JP JPMORGAN IBM AT&T NFL NBA MLB PGA PNC UPS BP GE GM RW WM WK NY NYC LA DC TX CA YMCA YWCA LLC LP LTD PBS NPR MIT UCLA USC UCSF UCSD USO ASPCA SPCA AIDS HIV NAACP ACLU II III IV VI VII PTA PTO PTSA STEM CEO IRS FBO DBA FDN TR TUA UW UA UTA NA'.split(' '),
);

// "THE FORD FOUNDATION" -> "The Ford Foundation". Pehle se mixed case ho to waisa hi rehne do
export function niceName(raw) {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!s || /[a-z]/.test(s)) return s;
  return s
    .split(' ')
    .map((word, i) => {
      const bare = word.replace(/[^A-Z0-9]/g, '');
      if (KEEP.has(bare) || /^([A-Z]\.)+$/.test(word) || (bare.length > 1 && !/[AEIOUY]/.test(bare) && !/^(INC|CTR|ST|DR|MR|MRS|JR|SR|MT|FT|ASSN|NTL|DEPT|DIST|GRP|SCH|CNTY|HLTH|MNGT|MGMT|SVCS?|CTY|BLDG|PRTNRS)$/.test(bare))) return word;
      const low = word.toLowerCase();
      if (i && SMALL.has(low)) return low;
      return low.replace(/(^|[-/(&."])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/^(mc|o')([a-z])/i, (_, a, b) => a[0].toUpperCase() + a.slice(1) + b.toUpperCase());
    })
    .join(' ');
}

const SUFFIX = /\b(INC|INCORPORATED|CORP|CORPORATION|CO|COMPANY|LLC|LTD|LIMITED|NFP|THE)\b/g;

// Milane ke liye: "The Ford Foundation, Inc." aur "FORD FOUNDATION" ek hi
export function normalise(name) {
  return String(name ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/&/g, ' AND ')
    .replace(/['’.]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(SUFFIX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const normKey = (name, state) => `${normalise(name)}|${state || '-'}`;

export const usState = (code) => {
  const s = String(code ?? '').trim().toUpperCase();
  return Object.hasOwn(STATE_NAMES, s) ? s : null;
};

export const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  PR: 'Puerto Rico', GU: 'Guam', VI: 'U.S. Virgin Islands', AS: 'American Samoa', MP: 'Northern Mariana Islands',
  FM: 'Micronesia', MH: 'Marshall Islands', PW: 'Palau',
};
