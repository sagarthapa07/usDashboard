import { DonorAmountType } from '../../../datatype';

export const NOT_AVAILABLE = 'Information Not Available';

// Har kism ki rakam ka apna naam. Inhe kabhi ek saath nahi jodte.
export const AMOUNT_LABELS: Record<
  DonorAmountType,
  { tab: string; total: string; chart: string; column: string; note: string }
> = {
  paid: {
    tab: 'Paid',
    total: 'Grants Paid',
    chart: 'Annual Grant Payments',
    column: 'Amount Paid',
    note: 'Grants and contributions actually paid during the tax year (Form 990-PF, Part XIV, line 3a).',
  },
  approved_future: {
    tab: 'Approved for future',
    total: 'Approved for Future Payment',
    chart: 'Annual Approvals for Future Payment',
    column: 'Amount Approved',
    note: 'Grants approved for payment in later years, not yet paid (Form 990-PF, Part XIV, line 3b).',
  },
  obligated: {
    tab: 'Obligated',
    total: 'Funds Obligated',
    chart: 'Annual Grant Obligations',
    column: 'Amount Obligated',
    note: 'Total obligated to date on each grant, counted once in the fiscal year the grant was first made. Money actually paid out (outlays) is shown separately.',
  },
  awarded: {
    tab: 'Awarded',
    total: 'Funding Awarded',
    chart: 'Annual Grant Funding',
    column: 'Amount Awarded',
    note: 'Fiscal-year award amount of each project reported by NIH RePORTER, under the institute that administers it. Contracts and in-house research are not included.',
  },
};

export const AMOUNT_RANGES = [
  { label: 'Any amount', min: '', max: '' },
  { label: 'Under $10K', min: '', max: '9999.99' },
  { label: '$10K – $50K', min: '10000', max: '50000' },
  { label: '$50K – $250K', min: '50000', max: '250000' },
  { label: '$250K – $1M', min: '250000', max: '1000000' },
  { label: 'Over $1M', min: '1000000', max: '' },
];

export const STATE_NAMES: Record<string, string> = {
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

// 12400000 -> "$12.4M"
export function shortMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return NOT_AVAILABLE;
  for (const [size, letter] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    // 999,950 ko "$1,000.0K" nahi, "$1M"
    if (Math.abs(value) >= size * 0.99995) {
      const n = value / size;
      return `$${n.toFixed(n >= 100 ? 0 : 1).replace(/\.0$/, '')}${letter}`;
    }
  }
  return `$${Math.round(value)}`;
}

export interface ChartPoint {
  x: number;
  y: number;
  year: number;
  total: number;
  awards: number;
}

const H = 250;
const PAD = { left: 56, right: 26, top: 30, bottom: 34 };

// Axis ke gol-gol number: 0, 1M, 2M, 3M, 4M
export function ticks(max: number): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw)!;
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => i * step);
}

export function areaChart(years: { year: number; total: number; awards: number }[], width: number) {
  const scale = ticks(Math.max(0, ...years.map((y) => y.total)));
  const top = scale.at(-1)!;
  const inner = { w: width - PAD.left - PAD.right, h: H - PAD.top - PAD.bottom };
  const y = (v: number) => PAD.top + inner.h * (1 - v / top);

  // Beech ka koi saal khali ho to bhi uski jagah rehti hai (0)
  const first = years[0]?.year ?? 0;
  const last = years.at(-1)?.year ?? 0;
  const all = years.length
    ? Array.from({ length: last - first + 1 }, (_, i) => years.find((v) => v.year === first + i) ?? { year: first + i, total: 0, awards: 0 })
    : [];
  const gap = all.length > 1 ? (inner.w - 54) / (all.length - 1) : 0;
  const points: ChartPoint[] = all.map((v, i) => ({
    ...v,
    x: all.length > 1 ? PAD.left + 34 + gap * i : PAD.left + inner.w / 2,
    y: y(v.total),
  }));

  const line = smooth(points);
  const floor = y(0);
  return {
    width,
    height: H,
    left: PAD.left,
    right: width - PAD.right,
    floor,
    ticks: scale.map((v) => ({ y: y(v), label: v ? shortMoney(v) : '$0' })),
    points,
    line,
    area: points.length > 1 ? `${line} L ${points.at(-1)!.x} ${floor} L ${points[0].x} ${floor} Z` : '',
  };
}

// Monotone cubic: line gol dikhti hai par asli point se upar-neeche nahi jhulti
function smooth(p: ChartPoint[]): string {
  if (p.length < 2) return '';
  const slope = p.slice(1).map((b, i) => (b.y - p[i].y) / (b.x - p[i].x));
  const tangent = p.map((_, i) => {
    const a = slope[i - 1];
    const b = slope[i];
    if (a === undefined) return b;
    if (b === undefined) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return p.slice(1).reduce((path, b, i) => {
    const a = p[i];
    const d = (b.x - a.x) / 3;
    return `${path} C ${a.x + d} ${a.y + tangent[i] * d}, ${b.x - d} ${b.y - tangent[i + 1] * d}, ${b.x} ${b.y}`;
  }, `M ${p[0].x} ${p[0].y}`);
}
