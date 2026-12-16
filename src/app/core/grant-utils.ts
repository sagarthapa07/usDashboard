import { GrantCardData, GrantDetailView, LatestGrantApiItem } from '../../datatype';

/* =====================================================
   TIMEZONE: grants US ke hain, to "aaj" US time se
   ===================================================== */
export const APP_TIMEZONE = 'America/New_York';

const todayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// US ki aaj ki date -> YYYY-MM-DD
export function todayStr(): string {
  const p = todayFormatter.formatToParts(new Date());
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/* =====================================================
   DATE HELPERS
   ===================================================== */
// Local date -> YYYY-MM-DD (toISOString India me din galat kar deta hai)
export function fmt(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

// "2026-11-17" -> Date (local midnight)
export function parse(s: string): Date {
  return new Date(s + 'T00:00:00');
}

// "November 13, 2026" -> "2026-11-13"
export function toIso(text: string): string {
  const d = new Date(`${text} 12:00:00`);
  if (isNaN(d.getTime())) return '';
  return fmt(d);
}

// Dono dates ke beech kitne din (from default: US ki aaj ki date)
export function daysBetween(date: string, from: string = todayStr()): number {
  return Math.round((parse(date).getTime() - parse(from).getTime()) / 86400000);
}

/* =====================================================
   TEXT HELPERS
   ===================================================== */
// "$5,000–$25,000" / "More than $1 million" -> sabse bada number
export function maxAmount(text: string | undefined): number {
  const nums = [...(text ?? '').matchAll(/(\d[\d,]*\.?\d*)\s*([kKmM])?/g)].map((m) => {
    let n = parseFloat(m[1].replace(/,/g, ''));
    const u = (m[2] ?? '').toLowerCase();
    if (u === 'k') n *= 1e3;
    if (u === 'm') n *= 1e6;
    return n;
  });
  return nums.length ? Math.max(...nums) : 0;
}

// "/opportunity/us-op/Some-Title" -> "Some-Title"
export function friendlyUrl(url?: string): string {
  return (url ?? '').split('?')[0].split('/').filter(Boolean).pop() ?? '';
}

export function stateFromTitle(title: string): string {
  const m =
    title.match(/\(([^)]+)\)\s*$/) ??
    title.match(/\s(?:in|-)\s+([A-Z][A-Za-z ]+?)(?:\s+\d{4})?$/);
  return m ? m[1].trim() : 'USA';
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/* =====================================================
   LIST ITEM -> CARD
   ===================================================== */
const TONES = [
  'blue', 'red', 'indigo', 'gold', 'pink',
  'slate', 'green', 'purple', 'teal', 'orange',
];

function toType(category: string): GrantCardData['type'] {
  const known = ['Grant', 'Program', 'Fellowship', 'Scholarship'] as const;
  return known.find((k) => k.toLowerCase() === category.trim().toLowerCase()) ?? 'Grant';
}

export function mapGrantToCard(g: LatestGrantApiItem): GrantCardData {
  return {
    id: g.id,
    title: g.title.replace(/^"+/, '').trim(),
    donor: g.donorAgency.trim(),
    amount: g.grantSize,
    type: toType(g.category),
    category: g.category,
    state: stateFromTitle(g.title),
    posted: toIso(g.posted),
    deadline: toIso(g.deadline),
    image: g.image,
    url: g.url,
    isNew: toIso(g.posted) === todayStr(),
    isFav: false,
    icon: 'bi-geo-alt',
    tone: TONES[Number(g.id) % TONES.length],
  };
}

/* =====================================================
   DETAIL API RESPONSE -> PANEL DATA
   ===================================================== */
// "[Alabama]-[Alaska]..." -> label ("All States" / "Texas, Ohio +3 more")
function parseStates(stateString?: string, type?: string): { label: string; full: string } {
  const list = (stateString ?? '')
    .split(']-[')
    .map((s) => s.replace(/[\[\]]/g, '').trim())
    .filter(Boolean);

  if ((type ?? '').toUpperCase().includes('ALL STATES') || list.length >= 50) {
    return { label: 'All States', full: list.join(', ') };
  }
  if (!list.length) return { label: 'USA', full: '' };

  const head = list.slice(0, 3).join(', ');
  const more = list.length > 3 ? ` +${list.length - 3} more` : '';
  return { label: head + more, full: list.join(', ') };
}

// grantContent me "Requirements" / "Eligibility" heading ke neeche ki lines
function extractEligibility(html: string): string[] {
  if (!html) return [];

  const blocks = [...html.matchAll(/<(p|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => ({ tag: m[1].toLowerCase(), raw: m[2], text: stripHtml(m[2]) }))
    .filter((b) => b.text);

  const isHeading = (b: { tag: string; raw: string }) =>
    /^h[1-6]$/.test(b.tag) || /^\s*<(strong|b)\b[^>]*>[\s\S]*<\/(strong|b)>\s*$/i.test(b.raw);

  const start = blocks.findIndex(
    (b) => isHeading(b) && /(eligib|requirement|who can apply|who may apply)/i.test(b.text),
  );
  if (start < 0) return [];

  const out: string[] = [];
  for (let i = start + 1; i < blocks.length; i++) {
    if (isHeading(blocks[i])) break;
    if (/^(for more (information|details)|visit|click here)/i.test(blocks[i].text)) continue;
    out.push(blocks[i].text);
  }
  return out;
}

export function mapDetail(res: any): GrantDetailView | null {
  const r = res?.result;
  if (!r) return null;

  // Pehle grantStates (array) se, nahi to purani statestring se
  const stateNames: string[] = (r.grantStates ?? []).map((s: any) => s.stateName).filter(Boolean);
  const cityNames: string[] = (r.grantCities ?? []).map((c: any) => c.cityName).filter(Boolean);
  const fromString = parseStates(r.statestring, r.stcttype);

  let locationLabel = fromString.label;
  let locationFull = fromString.full;
  if (stateNames.length) {
    const head = stateNames.slice(0, 3).join(', ');
    const more = stateNames.length > 3 ? ` +${stateNames.length - 3} more` : '';
    locationLabel = head + more;
    locationFull = [...cityNames, ...stateNames].join(', ');
  }

  const contentHtml: string = r.grantContent ?? '';
  const intro = (r.shortIntro ?? '').trim() || stripHtml(contentHtml).slice(0, 300);

  return {
    title: (r.grantTitle ?? '').trim(),
    image: r.grantLogoImage ?? '',
    intro,
    contentHtml,
    amount: r.grantSize || 'Not Available',
    type: r.grantType || 'Grant',
    duration: /not mentioned/i.test(r.grantDuration ?? '') ? '' : (r.grantDuration ?? ''),
    donor: (r.donorAgency ?? '').trim(),
    focus: (r.urlData?.metaKeywords ?? '').trim(),
    locationLabel,
    locationFull,
    posted: toIso(r.postDate ?? ''),
    deadline: r.onGoingGrants === 1 ? '' : toIso(r.deadLineDate ?? ''),
    ongoing: r.onGoingGrants === 1,
    linkUrl: r.linkUrl ?? '',
    eligibility: extractEligibility(contentHtml),
  };
}

// "$10,000 to $100,000" -> 55000 (range ka beech), "Less than $1000" -> 500,
// "More than $1 million" -> 1000000 (kam se kam itna), "Not Available" -> 0
export function rangeAmount(size: string): number {
  const nums = [...size.matchAll(/([\d,.]+)\s*(million)?/gi)]
    .map((m) => parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1_000_000 : 1))
    .filter((n) => n > 0);
  if (!nums.length) return 0;
  if (nums.length > 1) return (nums[0] + nums[1]) / 2;
  return /less/i.test(size) ? nums[0] / 2 : nums[0];
}
