import { Component, DestroyRef, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import {
  Observable,
  Subscription,
  catchError,
  concat,
  finalize,
  from,
  map,
  merge,
  mergeMap,
  of,
  switchMap,
  tap,
  timeout,
} from 'rxjs';

import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { friendlyUrl, rangeAmount } from '../../core/grant-utils';
import { ALL_STATES, StateGrants } from '../../core/state-grants';
import { XLSX_TYPE, XlsxStyle, buildXlsx } from '../../core/xlsx';
import {
  ADV_CLOSING_SOON_DAYS,
  ADV_GRANT_TYPES,
  FI_PERIODS,
  FI_REPORTS,
  FI_SECTORS,
  FI_TABS,
} from '../../core/mock-data';
import {
  AdvanceSearchRequest,
  InsightGrant,
  InsightQuery,
  InsightReportKey,
  InsightTabKey,
} from '../../../datatype';
import { US_MAP_VIEWBOX, US_STATE_PATHS } from '../grant-map/us-map-data';
import {
  addDays,
  addMonths,
  arcPath,
  change,
  isoDay,
  niceStep,
  smoothPath,
} from './insight-utils';

const CACHE_KEY = 'gfu_insights';
const PARALLEL = 6; // ek saath itni hi requests
const SAMPLE_SIZE = 100; // Donor Insights itni nayi grants se banta hai
const ALL_GRANTS = 50_000; // poore period ki grants ek hi request me
const OTHERS_COLOR = '#d5dbe5';

// Trend chart ka size (SVG units)
const CHART = { w: 760, h: 236, left: 52, right: 24, top: 36, bottom: 30 };

// Map ke rang: kam grants -> zyada grants
const MAP_LEVELS = [14, 32, 52, 74, 100].map(
  (p) => `color-mix(in srgb, var(--primaryClr) ${p}%, var(--whiteClr))`,
);

// null = load nahi hua, undefined = abhi aana baaki
type Count = number | null | undefined;

@Component({
  selector: 'app-funding-insights',
  imports: [DecimalPipe, NgTemplateOutlet],
  templateUrl: './funding-insights.html',
  styleUrl: './funding-insights.scss',
})
export class FundingInsights implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  private stateGrants = inject(StateGrants);
  private destroyRef = inject(DestroyRef);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly tabs = FI_TABS;
  readonly periods = FI_PERIODS;
  readonly types = ADV_GRANT_TYPES;
  readonly reports = FI_REPORTS;
  readonly viewBox = US_MAP_VIEWBOX;
  readonly chart = CHART;
  readonly stateTotal = US_STATE_PATHS.length;
  readonly sampleSize = SAMPLE_SIZE;

  /* ---------- Filters ---------- */
  tab = signal<InsightTabKey>('overview');
  months = signal(12);
  type = signal(''); // '' = All Grant Types

  /* ---------- Data ---------- */
  private counts = signal<Record<string, number | null>>({});
  sample = signal<InsightGrant[] | null>(null); // null = abhi aana baaki
  private loadingCounts = signal(true);
  loading = computed(() => this.loadingCounts() || this.stateGrants.loading());
  failed = computed(
    () => this.stateGrants.failed() || Object.values(this.counts()).some((v) => v === null),
  );

  private memberId = 0;
  private loadSub?: Subscription;
  private today = new Date();

  ngOnInit(): void {
    if (this.isBrowser) this.load();
  }

  setMonths(value: string): void {
    this.months.set(Number(value));
    this.load();
  }

  setType(value: string): void {
    this.type.set(value);
    this.load();
  }

  /* =====================================================
     LOAD
     Har number = AdvanceGrantsSearch ka item2 (total), alag-alag filter ke saath.
     Jo ek baar aa gaya wo sessionStorage me rehta hai, isliye Retry sirf bache hue
     numbers mangata hai aur filter wapas badalne par turant dikhta hai.
     ===================================================== */
  load(): void {
    this.loadSub?.unsubscribe();
    this.today = new Date();
    this.counts.set({});
    this.sample.set(null);
    this.hoverMonth.set(null);
    this.loadingCounts.set(true);
    this.stateGrants.load();

    const cache = this.readCache();
    const type = this.type();

    this.loadSub = this.resolveMemberId()
      .pipe(
        switchMap((id) => {
          this.memberId = id;
          const queries = this.queries();
          const counts$ = from(queries).pipe(
            mergeMap(
              ([key, q]) => this.count(q, type, cache).pipe(map((n) => ({ key, n }))),
              PARALLEL,
            ),
            tap(({ key, n }) => this.counts.update((c) => ({ ...c, [key]: n }))),
          );
          const total = queries[0][1];
          const funding$ = this.loadFunding(total, type, cache);
          return concat(merge(funding$, counts$), this.loadSample(total, type));
        }),
        // Beech me filter badle ya page chhode, tab bhi jitna aaya utna save ho
        finalize(() => this.saveCache(cache)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ complete: () => this.loadingCounts.set(false) });
  }

  // Saari ginti ki list: [key, filter]. Upar wale pehle load hote hain
  private queries(): [string, InsightQuery][] {
    const t = this.today;
    const n = this.months();
    const range = (by: 'PD' | 'DD', a: Date, b: Date): InsightQuery => ({
      by,
      from: isoDay(a),
      to: isoDay(b),
    });

    const month = new Date(t.getFullYear(), t.getMonth(), 1);
    const start = addMonths(month, 1 - n);
    const now = range('PD', start, t);

    const list: [string, InsightQuery][] = [
      ['total', now],
      ['totalBefore', range('PD', addMonths(start, -n), addMonths(t, -n))],
      ['month', range('PD', month, t)],
      ['monthBefore', range('PD', addMonths(month, -1), addMonths(t, -1))],
      ['closing', range('DD', t, addDays(t, ADV_CLOSING_SOON_DAYS))],
      ['closingBefore', range('DD', addDays(t, -ADV_CLOSING_SOON_DAYS - 1), addDays(t, -1))],
    ];

    for (let i = 0; i < n; i++) {
      const first = addMonths(start, i);
      const last = addDays(addMonths(first, 1), -1);
      list.push([`m:${i}`, range('PD', first, last > t ? t : last)]);
    }

    for (const s of FI_SECTORS) list.push([`sec:${s.name}`, { ...now, issues: [s.name] }]);
    list.push(['secAny', { ...now, issues: FI_SECTORS.map((s) => s.name) }]);

    return list;
  }

  private search$(q: InsightQuery, type: string, pageSize: number): Observable<any> {
    const payload = {
      pageIndex: 1,
      pageSize,
      memberId: String(this.memberId),
      Platform: 'US-DASHBOARD',
      UserIP: '',
      ViewType: 'Local',
      filterBy: q.by,
      fromDate: q.from,
      toDate: q.to,
      SearchText: '',
      deadlineFreeGrants: false,
      // Deadline wali ginti me true bhejne par API date filter chhod deti hai
      includeExpired: q.by === 'PD',
      issues: q.issues ?? [],
      states: [],
      grantSizes: [],
      grantTypes: type ? [type] : [],
      donors: [],
    } as unknown as AdvanceSearchRequest;

    return this.api.advanceGrantsSearch(payload).pipe(
      timeout(30_000),
      map((res: any) => {
        if (res?.successCode !== 1) throw new Error(res?.message || 'Search failed');
        return res;
      }),
    );
  }

  private count(
    q: InsightQuery,
    type: string,
    cache: Record<string, number>,
  ): Observable<number | null> {
    const key = JSON.stringify([type, q]);
    if (key in cache) return of(cache[key]);

    return this.search$(q, type, 1).pipe(
      map((res) => (cache[key] = Number(res.item2) || 0)),
      catchError((err) => {
        console.error('Insights count error:', q, err);
        return of(null);
      }),
    );
  }

  // Har mahine ki funding: us mahine publish hui har grant ki apni range jodkar.
  // API exact amount nahi deti, sirf range ("$10,000 to $100,000").
  private loadFunding(
    q: InsightQuery,
    type: string,
    cache: Record<string, number>,
  ): Observable<unknown> {
    const n = this.months();
    const keys = Array.from({ length: n }, (_, i) => JSON.stringify([type, 'funding', q.from, i]));
    const show = (values: (number | null)[]) =>
      this.counts.update((c) => ({
        ...c,
        ...Object.fromEntries(values.map((v, i) => [`f:${i}`, v])),
      }));

    if (keys.every((k) => k in cache)) {
      show(keys.map((k) => cache[k]));
      return of(null);
    }

    const start = addMonths(this.today, 1 - n);
    return this.search$(q, type, ALL_GRANTS).pipe(
      tap((res) => {
        const list: any[] = res.item1 ?? [];
        if (list.length < Number(res.item2)) throw new Error('Grant list is incomplete');

        const sums: number[] = new Array(n).fill(0);
        for (const g of list) {
          const d = new Date(g.postDate);
          const i =
            (d.getFullYear() - start.getFullYear()) * 12 + d.getMonth() - start.getMonth();
          if (i in sums) sums[i] += rangeAmount(String(g.grantSize ?? ''));
        }
        sums.forEach((v, i) => (cache[keys[i]] = v));
        show(sums);
      }),
      catchError((err) => {
        console.error('Insights funding error:', err);
        show(keys.map(() => null));
        return of(null);
      }),
    );
  }

  private loadSample(q: InsightQuery, type: string): Observable<InsightGrant[]> {
    return this.search$(q, type, SAMPLE_SIZE).pipe(
      map((res): InsightGrant[] =>
        (res.item1 ?? []).map((g: any) => ({
          title: String(g.grantTitle ?? '').trim(),
          donor: String(g.donorAgency ?? '').trim() || 'Not specified',
          type: String(g.grantType ?? '').trim() || 'Grant',
          amount: g.grantSize || 'Not Available',
          deadline: String(g.deadLineDate ?? '').trim() || 'Not specified',
          url: String(g.friendlyUrltext ?? ''),
        })),
      ),
      catchError((err) => {
        console.error('Insights sample error:', err);
        return of([]);
      }),
      tap((list) => this.sample.set(list)),
    );
  }

  private resolveMemberId(): Observable<number> {
    const id = this.auth.getMemberId();
    const key = this.auth.getMemberKey();
    if (id || !key) return of(id);
    return this.api.decryptData(key).pipe(
      map((res) => Number(res?.data) || 0),
      catchError(() => of(0)),
    );
  }

  // Cache sirf aaj ke liye: agle din naye numbers
  private readCache(): Record<string, number> {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? '{}');
      return c.day === isoDay(this.today) ? c.counts : {};
    } catch {
      return {};
    }
  }

  private saveCache(counts: Record<string, number>): void {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ day: isoDay(this.today), counts }));
    } catch {
      // storage band / full ho to cache ke bina chalega
    }
  }

  private get(key: string): Count {
    return this.counts()[key];
  }

  /* =====================================================
     KPI CARDS
     ===================================================== */
  // Saare mahino ki funding ka jod, isliye card aur chart hamesha match karte hain
  funding = computed((): Count => {
    let sum = 0;
    for (let i = 0; i < this.months(); i++) {
      const v = this.get(`f:${i}`);
      if (v == null) return v; // saare mahine ek saath aate hain
      sum += v;
    }
    return sum;
  });

  cards = computed(() => [
    {
      title: 'Total Grants',
      icon: 'bi-file-earmark-text',
      tone: 'blue',
      money: false,
      value: this.get('total'),
      delta: change(this.get('total'), this.get('totalBefore')),
      note: `vs. previous ${this.months()} months`,
    },
    {
      title: 'Total Funding (Est.)',
      icon: 'bi-currency-dollar',
      tone: 'green',
      money: true,
      value: this.funding(),
      delta: null,
      note: 'Estimated from funding ranges',
    },
    {
      title: 'New Grants (This Month)',
      icon: 'bi-stars',
      tone: 'purple',
      money: false,
      value: this.get('month'),
      delta: change(this.get('month'), this.get('monthBefore')),
      note: 'vs. same days last month',
    },
    {
      title: `Closing Soon (Next ${ADV_CLOSING_SOON_DAYS} Days)`,
      icon: 'bi-clock',
      tone: 'orange',
      money: false,
      value: this.get('closing'),
      delta: change(this.get('closing'), this.get('closingBefore')),
      note: `vs. previous ${ADV_CLOSING_SOON_DAYS} days`,
    },
  ]);

  /* =====================================================
     TREND (line chart)
     ===================================================== */
  trendMode = signal<'grants' | 'funding'>('grants');
  hoverMonth = signal<number | null>(null);

  trend = computed(() => {
    const n = this.months();

    return Array.from({ length: n }, (_, i) => {
      const d = new Date(this.today.getFullYear(), this.today.getMonth() - n + 1 + i, 1);
      const count = this.get(`m:${i}`);
      const partial = i === n - 1; // ye mahina abhi chal raha hai
      return {
        name: d.toLocaleString('en-US', { month: 'short' }),
        full: d.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
        count,
        funding: this.get(`f:${i}`),
        partial,
        delta: partial || !i ? null : change(count, this.get(`m:${i - 1}`)),
      };
    });
  });

  private trendValues = computed(() =>
    this.trend().map((m) => (this.trendMode() === 'funding' ? m.funding : m.count)),
  );
  trendReady = computed(() => this.trendValues().every((v) => v !== undefined));
  trendFailed = computed(() => this.trendValues().every((v) => v === null));

  line = computed(() => {
    const money = this.trendMode() === 'funding';
    const format = (v: number) => (money ? this.money(v) : v.toLocaleString('en-US'));
    const months = this.trend();
    const values = this.trendValues().map((v) => v ?? 0);

    const step = niceStep(Math.max(...values) / 5);
    const lines = Math.max(1, Math.ceil(Math.max(...values) / step));
    const { w, h, left, right, top, bottom } = CHART;
    const floor = h - bottom;
    const y = (v: number) => floor - (v / (step * lines)) * (floor - top);
    const gap = (w - left - right) / (months.length - 1);

    const points = months.map((m, i) => ({
      x: left + i * gap,
      y: y(values[i]),
      name: m.name,
      label: format(values[i]),
      title: `${m.full}: ${format(values[i])}${money ? '' : ' grants'}`,
    }));
    const d = smoothPath(points);

    return {
      points,
      gap,
      d,
      area: `${d}L${w - right},${floor}L${left},${floor}Z`,
      ticks: Array.from({ length: lines + 1 }, (_, i) => ({
        y: y(i * step),
        label: format(i * step),
      })),
    };
  });

  // Hover nahi ho to aakhri mahina
  activePoint = computed(() => {
    const p = this.line().points[this.hoverMonth() ?? this.months() - 1];
    const half = p.label.length * 4 + 10; // label ke dabbe ki aadhi chaudai
    // Kinare par dabba chart se bahar na kate
    return { ...p, half, shift: Math.min(0, CHART.w - 2 - p.x - half) };
  });

  /* =====================================================
     SECTORS (donut)
     ===================================================== */
  hoverSector = signal<string | null>(null);

  sectors = computed(() => {
    const rows = FI_SECTORS.map((s) => ({ ...s, count: this.get(`sec:${s.name}`) ?? 0 })).sort(
      (a, b) => b.count - a.count,
    );
    // Baaki = jo grant upar ke kisi sector me nahi
    const total = this.get('total') ?? 0;
    rows.push({
      name: 'Others',
      label: 'Others',
      color: OTHERS_COLOR,
      count: Math.max(0, total - (this.get('secAny') ?? total)),
    });

    const sum = rows.reduce((s, r) => s + r.count, 0);
    let at = 0;
    return rows.map((r) => {
      const share = sum ? r.count / sum : 0;
      const start = at;
      at += share;
      return { ...r, percent: share * 100, d: share ? arcPath(start, at) : '' };
    });
  });

  sectorsReady = computed(
    () =>
      this.get('total') !== undefined &&
      this.get('secAny') !== undefined &&
      FI_SECTORS.every((s) => this.get(`sec:${s.name}`) !== undefined),
  );

  maxSector = computed(() => Math.max(1, ...this.sectors().map((s) => s.count)));
  topSector = computed(() => this.sectors()[0]); // Others hamesha aakhir me

  donutCenter = computed(() => {
    const s = this.sectors().find((x) => x.name === this.hoverSector());
    return s
      ? { value: s.count, label: s.label }
      : { value: this.get('total') ?? null, label: 'Grants' };
  });

  /* =====================================================
     STATES (map + top 5 + list)
     Ginti Grant Map wali hi hai: saari grants, upar ke period / type filter yahan nahi lagte
     ===================================================== */
  states = computed(() => {
    const counts = this.stateGrants.counts();
    return US_STATE_PATHS.map((s) => ({ ...s, count: counts[s.name] as Count }));
  });
  allStates = computed(() => this.stateGrants.counts()[ALL_STATES]);
  statesLoaded = computed(() => this.states().filter((s) => s.count !== undefined).length);
  statesReady = computed(() => this.statesLoaded() === US_STATE_PATHS.length);

  rankedStates = computed(() =>
    this.states()
      .flatMap((s) => (s.count == null ? [] : [{ code: s.code, name: s.name, count: s.count }]))
      .sort((a, b) => b.count - a.count),
  );
  topStates = computed(() => this.rankedStates().slice(0, 5));
  maxState = computed(() => this.rankedStates()[0]?.count || 1);

  // 4 limits = 5 rang. Har rang me lagbhag barabar states, taaki DC jaisi ek bahut
  // kam wali jagah se poora map ek hi rang ka na ho jaye
  private limits = computed(() => {
    const counts = this.rankedStates().map((s) => s.count).reverse(); // kam -> zyada
    const step = niceStep(((counts.at(-1) ?? 0) - (counts[0] ?? 0)) / 50);
    let last = 0;
    return [1, 2, 3, 4].map((i) => {
      const n = counts[Math.floor((counts.length * i) / 5)] ?? 0;
      return (last = Math.max(last + step, Math.round(n / step) * step));
    });
  });

  legend = computed(() => {
    const [a, b, c, d] = this.limits();
    const f = (n: number) => n.toLocaleString('en-US');
    return [
      `${f(d)}+`,
      `${f(c)} – ${f(d - 1)}`,
      `${f(b)} – ${f(c - 1)}`,
      `${f(a)} – ${f(b - 1)}`,
      `< ${f(a)}`,
    ].map((label, i) => ({ label, color: MAP_LEVELS[4 - i] }));
  });

  mapStates = computed(() => {
    const ready = this.statesReady(); // aadhe data par rang baar-baar na badle
    const limits = this.limits();
    return this.states().map((s) => {
      const count = s.count;
      const level = ready && count != null ? limits.filter((x) => count >= x).length : -1;
      return { ...s, fill: MAP_LEVELS[level] ?? 'var(--disabledBgClr)', dark: level > 2 };
    });
  });

  readonly mapModes = [
    { key: 'short', label: 'Short' },
    { key: 'names', label: 'Names' },
    { key: 'pins', label: 'Pins' },
  ] as const;
  mapMode = signal<'short' | 'names' | 'pins'>('short');

  selectedCode = signal<string | null>(null);
  hoverCode = signal<string | null>(null);
  stateSearch = signal('');

  selected = computed(() => this.states().find((s) => s.code === this.selectedCode()) ?? null);
  hovered = computed(() => this.states().find((s) => s.code === this.hoverCode()) ?? null);
  foundStates = computed(() => {
    const q = this.stateSearch().trim().toLowerCase();
    return this.rankedStates().filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase() === q,
    );
  });

  // Overview se click => By State tab. Wahan dobara click => selection hatao
  pickState(code: string): void {
    const same = this.tab() === 'state' && this.selectedCode() === code;
    this.selectedCode.set(same ? null : code);
    this.tab.set('state');
  }

  viewStateGrants(name: string): void {
    this.router.navigate(['/grants/states-counties'], { queryParams: { state: name } });
  }

  /* =====================================================
     KEY INSIGHTS
     ===================================================== */
  insights = computed(() => {
    const list: { icon: string; tone: string; strong: string; text: string }[] = [];
    const n = (v: number) => v.toLocaleString('en-US');

    const delta = this.cards()[0].delta;
    if (delta !== null) {
      const up = delta >= 0;
      list.push({
        icon: up ? 'bi-graph-up-arrow' : 'bi-graph-down-arrow',
        tone: up ? 'green' : 'red',
        strong: `${Math.abs(delta).toFixed(1)}% ${up ? 'more' : 'fewer'}`,
        text: `grants published than the previous ${this.months()} months.`,
      });
    }
    const sector = this.topSector();
    if (this.sectorsReady() && sector.count) {
      list.push({
        icon: 'bi-building',
        tone: 'purple',
        strong: sector.label,
        text: `has the highest number of grants (${n(sector.count)}).`,
      });
    }
    const state = this.topStates()[0];
    if (this.statesReady() && state?.count) {
      list.push({
        icon: 'bi-geo-alt',
        tone: 'blue',
        strong: state.name,
        text: `has the most grant opportunities (${n(state.count)}).`,
      });
    }
    const closing = this.get('closing');
    if (closing != null) {
      list.push({
        icon: 'bi-clock',
        tone: 'orange',
        strong: n(closing),
        text: `grants are closing in the next ${ADV_CLOSING_SOON_DAYS} days.`,
      });
    }
    return list;
  });

  /* =====================================================
     DONORS (sabse nayi SAMPLE_SIZE grants se)
     ===================================================== */
  private group(values: string[]) {
    const seen = new Map<string, number>();
    for (const v of values) seen.set(v, (seen.get(v) ?? 0) + 1);
    return [...seen]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }

  topDonors = computed(() => this.group((this.sample() ?? []).map((g) => g.donor)));
  // "Grant | Matching Grants" = do type
  topTypes = computed(() =>
    this.group((this.sample() ?? []).flatMap((g) => g.type.split('|').map((t) => t.trim()))),
  );
  recent = computed(() => (this.sample() ?? []).slice(0, 8));

  openGrant(g: InsightGrant): void {
    const slug = friendlyUrl(g.url);
    if (slug) this.router.navigate(['/grant', slug]);
  }

  /* =====================================================
     REPORTS (Excel)
     ===================================================== */
  // Poora data aane par hi download, adhoori report na bane
  reportReady(key: InsightReportKey): boolean {
    const has = (v: Count) => v != null;
    switch (key) {
      case 'summary':
        return this.cards().every((c) => has(c.value));
      case 'trend':
        return has(this.funding()) && this.trend().every((m) => has(m.count));
      case 'state':
        return this.states().every((s) => has(s.count));
      case 'sector':
        return (
          has(this.get('total')) &&
          has(this.get('secAny')) &&
          FI_SECTORS.every((s) => has(this.get(`sec:${s.name}`)))
        );
    }
  }

  private reportTable(key: InsightReportKey): string[][] {
    const n = (v: Count) => Math.round(v ?? 0).toLocaleString('en-US');
    const pct = (v: number | null) => (v === null ? '-' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`);

    switch (key) {
      case 'summary':
        return [
          ['Metric', 'Value', 'Change', 'Note'],
          ...this.cards().map((c) => [
            c.title,
            (c.money ? '$' : '') + n(c.value),
            pct(c.delta),
            c.note,
          ]),
        ];
      case 'trend':
        return [
          ['Month', 'Grants', 'Estimated funding', 'Change from last month'],
          ...this.trend().map((m) => [
            m.full + (m.partial ? ' (till today)' : ''),
            n(m.count),
            '$' + n(m.funding),
            pct(m.delta),
          ]),
        ];
      case 'state':
        return [
          ['State', 'Rank', 'Grants'],
          ...this.rankedStates().map((s, i) => [s.name, String(i + 1), n(s.count)]),
        ];
      case 'sector':
        return [
          ['Sector', 'Grants', 'Share'],
          ...this.sectors().map((s) => [s.label, n(s.count), `${s.percent.toFixed(1)}%`]),
        ];
    }
  }

  download(key: InsightReportKey): void {
    if (!this.isBrowser || !this.reportReady(key)) return;

    const { title } = FI_REPORTS.find((r) => r.key === key)!;
    const period = FI_PERIODS.find((p) => p.months === this.months())!.label;
    const filters =
      key === 'state' ? 'All grants' : `${period}  |  ${this.type() || 'All Grant Types'}`;
    const [head, ...body] = this.reportTable(key);

    const data = buildXlsx({
      name: title,
      widths: head.map((_, i) => (i ? 30 : 36)),
      freezeRows: 4,
      rows: [
        [{ text: title, style: XlsxStyle.title }],
        [
          {
            text: `GrantsforUS  |  ${filters}  |  ${isoDay(this.today)}`,
            style: XlsxStyle.note,
          },
        ],
        [],
        head.map((text) => ({ text, style: XlsxStyle.head })),
        ...body.map((row) =>
          row.map((text, i) => ({ text, style: i ? XlsxStyle.text : XlsxStyle.label })),
        ),
      ],
    });

    const url = URL.createObjectURL(new Blob([data], { type: XLSX_TYPE }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `funding-insights-${key}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ---------- Format: 1030000000 -> "$1.03B" ---------- */
  money(v: number): string {
    const short = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 2,
    });
    return '$' + short.format(v);
  }
}
