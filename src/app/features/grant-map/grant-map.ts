import { Component, OnInit, PLATFORM_ID, computed, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ActivityService, num, oneOf } from '../../core/activity.service';
import { MENU_ROUTES } from '../../core/mock-data';
import { ALL_STATES, StateGrants } from '../../core/state-grants';
import { US_MAP_VIEWBOX, US_STATE_PATHS } from './us-map-data';

/* ---------- Settings ---------- */
const DETAIL_ROUTE = '/grants/states-counties';
const MAP_W = 975;
const MAP_H = 610;
const ZOOM_MIN = 1;
const ZOOM_MAX = 4;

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
  count: number | null | undefined; // null = load nahi hua, undefined = aa raha hai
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
export class GrantMap implements OnInit {
  private router = inject(Router);
  private grants = inject(StateGrants);
  private activity = inject(ActivityService);
  private route = inject(ActivatedRoute);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly viewBox = US_MAP_VIEWBOX;

  /* ----- Data: States page wali API se (core/state-grants.ts) ----- */
  readonly loading = this.grants.loading;
  readonly failed = this.grants.failed;

  readonly states = computed<MapState[]>(() => {
    const counts = this.grants.counts();
    const known = US_STATE_PATHS.flatMap((s) => counts[s.name] ?? []);
    const min = Math.min(...known);
    const max = Math.max(...known);
    const ready = known.length && !this.loading(); // aadhe data par rang baar-baar na badle

    return US_STATE_PATHS.map((s) => {
      const count = counts[s.name];
      // Sabse kam wali state halki, sabse zyada wali gehri
      const t = ready && count != null ? (count - min) / (max - min || 1) : 0;
      const rgb = C_LOW.map((lo, i) => Math.round(lo + (C_HIGH[i] - lo) * t));
      return {
        ...s,
        count,
        fill: `rgb(${rgb.join(',')})`,
        dark: t > 0.55,
        callout: CALLOUTS[s.code] ?? null,
      };
    });
  });

  readonly sorted = computed(() =>
    [...this.states()].sort((a, b) => (b.count ?? -1) - (a.count ?? -1)),
  );

  // Panel me dikhne wali jagah: chuni hui state, warna poora US
  private place = computed(() => this.selected()?.name ?? ALL_STATES);
  readonly placeCount = computed(() => this.grants.counts()[this.place()]);
  readonly placeFunding = computed(() => this.grants.funding()[this.place()]);

  constructor() {
    // Ginti aate hi us jagah ki funding bhi mangao
    effect(() => {
      const name = this.place();
      if (this.placeCount() != null) untracked(() => this.grants.loadFunding(name));
    });

    this.restore();

    // State, zoom ya view badalte hi yaad rakho (page khulne wali pehli baar chhodkar)
    let first = true;
    effect(() => {
      const state = {
        code: this.selectedCode(),
        mode: this.mode(),
        k: this.k(),
        tx: this.tx(),
        ty: this.ty(),
      };
      if (first) {
        first = false;
        return;
      }
      untracked(() => this.remember(state));
    });
  }

  /* ----- Continue where you left off ----- */
  private restore(): void {
    const s = this.activity.resume('map', this.route);
    if (!s) return;
    const code = s['code'];
    if (US_STATE_PATHS.some((p) => p.code === code)) this.selectedCode.set(code as string);
    this.mode.set(oneOf(s['mode'], ['pins', 'short', 'names'], 'pins'));
    this.k.set(num(s['k'], ZOOM_MIN, ZOOM_MAX, ZOOM_MIN));
    this.tx.set(num(s['tx'], -MAP_W * ZOOM_MAX, 0, 0));
    this.ty.set(num(s['ty'], -MAP_H * ZOOM_MAX, 0, 0));
    this.clampPan();
  }

  private remember(state: { code: string | null; mode: MapMode; k: number }): void {
    if (!state.code && state.mode === 'pins' && state.k === 1) {
      this.activity.forget('map'); // sab wapas default: continue karne ko kuch nahi
      return;
    }
    const view = this.modes.find((m) => m.key === state.mode)?.label;
    this.activity.remember('map', {
      url: MENU_ROUTES['map'],
      detail: this.selected()?.name ?? 'All states',
      note: `${view} view · ${Math.round(state.k * 100)}% zoom`,
      state,
    });
  }

  ngOnInit(): void {
    if (this.isBrowser) this.grants.load();
  }

  reload(): void {
    this.grants.load();
  }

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

  selected = computed(() => this.states().find((s) => s.code === this.selectedCode()) ?? null);
  hovered = computed(() => this.states().find((s) => s.code === this.hoveredCode()) ?? null);
  // Jo state upar draw hogi (outline ke liye)
  active = computed(() => this.hovered() ?? this.selected());

  transform = computed(() => `translate(${this.tx()} ${this.ty()}) scale(${this.k()})`);

  /* ----- Format helpers: 1030000000 -> "$1.03B" ----- */
  money(n: number): string {
    const short = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 2,
    });
    return '$' + short.format(n);
  }

  // undefined = aa raha hai, null = nahi mila
  text(n: number | null | undefined): string {
    return n === undefined ? '…' : n === null ? '—' : n.toLocaleString('en-US');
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
