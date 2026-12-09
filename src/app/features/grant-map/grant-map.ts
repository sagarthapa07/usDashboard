import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { US_MAP_VIEWBOX, US_STATE_PATHS } from './us-map-data';

/* ---------- Settings ---------- */
const DETAIL_ROUTE = '/grants/states-counties';
const MAP_W = 975;
const MAP_H = 610;
const ZOOM_MIN = 1;
const ZOOM_MAX = 4;
const AVG_FUNDING = 260_000; // static: ek grant ka average (total funding dikhane ke liye)

// Static grants count (baad me API se aaye to bas ye object badal do)
const COUNTS: Record<string, number> = {
  AL: 213,
  AK: 117,
  AZ: 54,
  AR: 219,
  CA: 183,
  CO: 227,
  CT: 32,
  DE: 29,
  DC: 38,
  FL: 205,
  GA: 475,
  HI: 24,
  ID: 188,
  IL: 262,
  IN: 220,
  IA: 333,
  KS: 335,
  KY: 311,
  LA: 184,
  ME: 77,
  MD: 42,
  MA: 95,
  MI: 257,
  MN: 264,
  MS: 250,
  MO: 316,
  MT: 220,
  NE: 296,
  NV: 52,
  NH: 75,
  NJ: 88,
  NM: 126,
  NY: 244,
  NC: 323,
  ND: 156,
  OH: 287,
  OK: 275,
  OR: 136,
  PA: 195,
  RI: 41,
  SC: 116,
  SD: 216,
  TN: 311,
  TX: 766,
  UT: 115,
  VT: 49,
  VA: 412,
  WA: 126,
  WV: 196,
  WI: 289,
  WY: 95,
};

// Light -> dark blue (kam grants -> zyada grants)
const C_LOW = [226, 234, 246];
const C_HIGH = [44, 74, 133];

// Chhoti states (North-East) ke label map ke bahar right side me line ke saath aate hain
const CALLOUTS: Record<string, { x: number; y: number }> = {
  MA: { x: 934, y: 170 },
  RI: { x: 934, y: 186 },
  CT: { x: 934, y: 202 },
  NJ: { x: 934, y: 232 },
  DE: { x: 934, y: 250 },
  MD: { x: 934, y: 268 },
  DC: { x: 934, y: 286 },
};

// Names mode me bhi in states ka naam chhota (code) rehta hai, zoom 3x par poora naam dikhta hai
const TINY = new Set(['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD', 'DC']);
const FULL_NAME_ZOOM = 3;

export type MapMode = 'pins' | 'short' | 'names';

export interface MapState {
  code: string;
  name: string;
  d: string;
  cx: number;
  cy: number;
  count: number;
  funding: number;
  fill: string;
  dark: boolean; // gehra color => label safed
  callout: { x: number; y: number } | null;
}

@Component({
  selector: 'app-grant-map',
  imports: [],
  templateUrl: './grant-map.html',
  styleUrl: './grant-map.scss',
})
export class GrantMap {
  private router = inject(Router);

  readonly viewBox = US_MAP_VIEWBOX;

  /* ----- Data ----- */
  readonly states: MapState[] = (() => {
    const max = Math.max(...Object.values(COUNTS));
    return US_STATE_PATHS.map((s) => {
      const count = COUNTS[s.code] ?? 0;
      const t = Math.pow(count / max, 0.65);
      const rgb = C_LOW.map((lo, i) => Math.round(lo + (C_HIGH[i] - lo) * t));
      return {
        ...s,
        count,
        funding: count * AVG_FUNDING,
        fill: `rgb(${rgb.join(',')})`,
        dark: t > 0.55,
        callout: CALLOUTS[s.code] ?? null,
      };
    });
  })();

  readonly sorted = [...this.states].sort((a, b) => b.count - a.count);
  readonly totalGrants = this.states.reduce((s, x) => s + x.count, 0);
  readonly totalFunding = this.states.reduce((s, x) => s + x.funding, 0);

  /* ----- Map ka view: pins / short (TX) / names (Texas) ----- */
  readonly modes: { key: MapMode; label: string }[] = [
    { key: 'pins', label: 'Pins' },
    { key: 'short', label: 'Short' },
    { key: 'names', label: 'Names' },
  ];
  mode = signal<MapMode>('pins');

  // State ke andar kya likha dikhe
  labelText(s: MapState): string {
    if (this.mode() === 'short') return s.code;
    if (TINY.has(s.code) && this.k() < FULL_NAME_ZOOM) return s.code;
    return s.name;
  }

  // Callout (bahar wala label) tab dikhao jab zoom kam ho
  showCallout(s: MapState): boolean {
    return !!s.callout && this.k() < FULL_NAME_ZOOM;
  }

  /* ----- State (signals) ----- */
  selectedCode = signal<string | null>(null);
  hoveredCode = signal<string | null>(null);
  tip = signal<{ x: number; y: number } | null>(null);

  k = signal(1); // zoom
  tx = signal(0); // pan x
  ty = signal(0); // pan y

  selected = computed(() => this.states.find((s) => s.code === this.selectedCode()) ?? null);
  hovered = computed(() => this.states.find((s) => s.code === this.hoveredCode()) ?? null);
  // Jo state upar draw hogi (outline ke liye)
  active = computed(() => this.hovered() ?? this.selected());

  transform = computed(() => `translate(${this.tx()} ${this.ty()}) scale(${this.k()})`);

  /* ----- Format helpers ----- */
  money(n: number): string {
    return '$' + n.toLocaleString('en-US');
  }

  /* ----- Select ----- */
  toggleSelect(code: string): void {
    if (this.moved) return; // drag tha, click nahi
    this.selectedCode.set(this.selectedCode() === code ? null : code);
  }

  clearSelection(): void {
    this.selectedCode.set(null);
  }

  viewGrants(): void {
    const s = this.selected();
    if (!s) return;
    this.router.navigate([DETAIL_ROUTE], {
      queryParams: { state: s.name },
    });
  }

  /* ----- Tooltip ----- */
  onEnter(code: string): void {
    this.hoveredCode.set(code);
  }

  onMove(e: MouseEvent, wrap: HTMLElement): void {
    const r = wrap.getBoundingClientRect();
    this.tip.set({ x: e.clientX - r.left, y: e.clientY - r.top });
  }

  onLeave(): void {
    this.hoveredCode.set(null);
    this.tip.set(null);
  }

  /* ----- Zoom ----- */
  zoomBy(factor: number): void {
    this.setZoom(this.k() * factor, MAP_W / 2, MAP_H / 2);
  }

  resetZoom(): void {
    this.k.set(1);
    this.tx.set(0);
    this.ty.set(0);
  }

  onWheel(e: WheelEvent, svg: Element): void {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * MAP_W;
    const py = ((e.clientY - r.top) / r.height) * MAP_H;
    this.setZoom(this.k() * (e.deltaY < 0 ? 1.2 : 1 / 1.2), px, py);
  }

  // (px, py) point jagah par fixed rakh kar zoom karo
  private setZoom(next: number, px: number, py: number): void {
    const k = this.k();
    const nk = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
    if (nk === k) return;
    this.tx.set(px - ((px - this.tx()) * nk) / k);
    this.ty.set(py - ((py - this.ty()) * nk) / k);
    this.k.set(nk);
    this.clampPan();
  }

  private clampPan(): void {
    const k = this.k();
    this.tx.set(Math.min(0, Math.max(MAP_W - MAP_W * k, this.tx())));
    this.ty.set(Math.min(0, Math.max(MAP_H - MAP_H * k, this.ty())));
  }

  /* ----- Drag to pan ----- */
  private dragging = false;
  private moved = false;
  private startX = 0;
  private startY = 0;
  private baseX = 0;
  private baseY = 0;

  onDown(e: PointerEvent): void {
    this.dragging = true;
    this.moved = false;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.baseX = this.tx();
    this.baseY = this.ty();
  }

  onDrag(e: PointerEvent, svg: Element): void {
    if (!this.dragging || this.k() === 1) return;
    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) this.moved = true;
    if (!this.moved) return;
    const r = svg.getBoundingClientRect();
    this.tx.set(this.baseX + (dx / r.width) * MAP_W);
    this.ty.set(this.baseY + (dy / r.height) * MAP_H);
    this.clampPan();
  }

  onUp(): void {
    this.dragging = false;
    // click event ke baad moved reset ho
    setTimeout(() => (this.moved = false));
  }
}
