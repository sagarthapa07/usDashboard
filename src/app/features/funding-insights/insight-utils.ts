/* Funding Insights ke chhote helpers: tareekh, badlav % aur chart ki shape */

const p2 = (n: number) => String(n).padStart(2, '0');

export const isoDay = (d: Date): string =>
  `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

export const addDays = (d: Date, n: number): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// 31 March - 1 mahina = 28/29 Feb (3 March nahi)
export function addMonths(d: Date, n: number): Date {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}

// Pichhle samay se kitna % badla. Koi number pata na ho ya purana 0 ho to null
export function change(now: number | null | undefined, before: number | null | undefined): number | null {
  return now == null || !before ? null : ((now - before) / before) * 100;
}

// Agla "gol" number: 1, 2, 5, 10, 20, 25, 50, 100, 200, 250 ...
export function niceStep(raw: number): number {
  if (raw <= 1) return 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw && s % 1 === 0)!;
}

export interface Point {
  x: number;
  y: number;
}

// Points ke beech smooth line (upar-neeche overshoot nahi karti)
export function smoothPath(pts: Point[]): string {
  if (!pts.length) return '';
  return pts.slice(1).reduce((d, p, i) => {
    const a = pts[i];
    const mid = (a.x + p.x) / 2;
    return `${d}C${mid},${a.y} ${mid},${p.y} ${p.x},${p.y}`;
  }, `M${pts[0].x},${pts[0].y}`);
}

// Donut ka ek tukda. from / to = 0 se 1
export function arcPath(from: number, to: number, r = 100, inner = 56): string {
  const end = Math.min(to, from + 0.99999); // poora gola ek arc me nahi banta
  const at = (t: number, rad: number) => {
    const a = t * 2 * Math.PI - Math.PI / 2;
    return `${(rad * Math.cos(a)).toFixed(3)},${(rad * Math.sin(a)).toFixed(3)}`;
  };
  const big = end - from > 0.5 ? 1 : 0;
  return (
    `M${at(from, r)}A${r},${r} 0 ${big} 1 ${at(end, r)}` +
    `L${at(end, inner)}A${inner},${inner} 0 ${big} 0 ${at(from, inner)}Z`
  );
}
