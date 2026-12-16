import {
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { CompareService, COMPARE_MAX, CompareItem } from '../../core/compare';
import { mapDetail } from '../../core/grant-utils';
import { XLSX_TYPE, XlsxCell, XlsxStyle, buildXlsx } from '../../core/xlsx';
import { NotiPopupService } from '../../core/notipopup';

const FALLBACK_IMG = 'png/grant-default.png';
const RECORD_TYPE = 'Funding opportunity';

const CHIP_LIMIT = 10; // isse zyada chips ho to "+N more"

type RowKey =
  | 'areas'
  | 'match'
  | 'amount'
  | 'deadline'
  | 'type'
  | 'eligible'
  | 'states'
  | 'counties';

interface Row {
  key: RowKey;
  label: string;
  icon: string;
  kind: 'match' | 'money' | 'date' | 'text' | 'chips' | 'list';
}

interface Column {
  slug: string;
  title: string;
  donor: string;
  image: string;
  website: string;
  grantId: number;
  bookmarkId: number;
  saved: boolean;
  percent: number | null;
  cells: Record<RowKey, string[]>;
}

interface Prefs {
  states: string[];
  areas: string[];
}

const uniq = (list: any[]): string[] => [
  ...new Set(list.map((x) => String(x ?? '').trim()).filter(Boolean)),
];

@Component({
  selector: 'app-compare',
  imports: [RouterLink],
  templateUrl: './grant-compare.html',
  styleUrl: './grant-compare.scss',
})
export class GrantCompare implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  private noti = inject(NotiPopupService);
  private destroyRef = inject(DestroyRef);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  compare = inject(CompareService);

  readonly max = COMPARE_MAX;
  private memberId = 0;
  private busy = new Set<string>(); // save/remove request chal rahi hai (double click na ho)

  loading = signal(true);
  columns = signal<Column[]>([]);
  expanded = signal<ReadonlySet<RowKey>>(new Set()); // in rows ke saare chips dikh rahe hain

  readonly rows: Row[] = [
    { key: 'match', label: 'Alert Match', icon: 'bi-bullseye', kind: 'match' },
    { key: 'amount', label: 'Funding Range', icon: 'bi-database', kind: 'money' },
    { key: 'deadline', label: 'Application Deadline', icon: 'bi-calendar3', kind: 'date' },
    { key: 'type', label: 'Grant Type', icon: 'bi-layers', kind: 'text' },
    { key: 'eligible', label: 'Eligible Applicants', icon: 'bi-people', kind: 'list' },
    { key: 'areas', label: 'Focus Areas', icon: 'bi-tag', kind: 'chips' },
    { key: 'states', label: 'Focus States', icon: 'bi-map', kind: 'chips' },
    { key: 'counties', label: 'Focus Counties', icon: 'bi-geo-alt', kind: 'chips' },
  ];

  // Table ke upar-left corner ka summary
  summary = computed(() => {
    const cols = this.columns();
    const states = uniq(cols.flatMap((c) => c.cells.states));
    const areas = uniq(cols.flatMap((c) => c.cells.areas));
    const all = states.includes('All States');
    return {
      grants: cols.length,
      states: all ? 'All' : String(states.length),
      stateNames: all ? '' : states.slice(0, 3).join(', ') + (states.length > 3 ? '…' : ''),
      areas: areas.length,
    };
  });

  chips(c: Column, key: RowKey): string[] {
    const list = c.cells[key];
    return this.expanded().has(key) ? list : list.slice(0, CHIP_LIMIT);
  }

  hiddenChips(c: Column, key: RowKey): number {
    return Math.max(0, c.cells[key].length - CHIP_LIMIT);
  }

  toggleChips(key: RowKey): void {
    this.expanded.update((old) => {
      const next = new Set(old);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  ngOnInit(): void {
    if (this.isBrowser) this.load();
  }

  private load(): void {
    const items = this.compare.items();
    if (!items.length) {
      this.loading.set(false);
      return;
    }

    this.resolveMemberId()
      .pipe(
        switchMap((id) => {
          this.memberId = id;
          return forkJoin({
            prefs: this.loadPrefs(id),
            details: forkJoin(
              items.map((it) =>
                this.api
                  .getUsGrantDetail({ friendlyURL: it.slug, memberId: id, referenceId: 0 })
                  .pipe(catchError(() => of(null))),
              ),
            ),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ prefs, details }) => {
        this.columns.set(items.map((it, i) => this.toColumn(it, details[i], prefs)));
        this.loading.set(false);
      });
  }

  private resolveMemberId(): Observable<number> {
    const id = this.auth.getMemberId();
    if (id) return of(id);
    const key = this.auth.getMemberKey();
    if (!key) return of(0);
    return this.api.decryptData(key).pipe(
      map((res) => Number(res?.data) || 0),
      catchError(() => of(0)),
    );
  }

  /* ---------- Funding Alert settings ---------- */
  private loadPrefs(id: number): Observable<Prefs | null> {
    if (!id) return of(null);
    const names = (res: any, keys: string[]) => {
      const list = (Object.values(res ?? {}).find((v) => Array.isArray(v)) as any[]) ?? [];
      return uniq(list.map((i) => keys.map((k) => i?.[k]).find(Boolean)));
    };
    return forkJoin({
      states: this.api.getAlertStates(id),
      areas: this.api.getAlertAreas(id),
    }).pipe(
      map((r) => ({
        states: names(r.states, ['state', 'stateName', 'name']),
        areas: names(r.areas, ['issue', 'issueName', 'name']),
      })),
      catchError(() => of(null)),
    );
  }

  // States 40% + Areas 60% (Grant Details page wala formula)
  private matchPercent(
    p: Prefs | null,
    states: string[],
    issues: string[],
    focus: number,
  ): number | null {
    if (!p || (!p.states.length && !p.areas.length)) return null;
    const lower = (l: string[]) => new Set(l.map((x) => x.toLowerCase()));
    let score = 0;
    let weight = 0;

    if (p.states.length) {
      const set = lower(states);
      weight += 40;
      if (set.has('all states') || p.states.some((s) => set.has(s.toLowerCase()))) score += 40;
    }
    if (p.areas.length) {
      const set = lower(issues);
      const hit = p.areas.filter((a) => set.has(a.toLowerCase())).length;
      weight += 60;
      score += 60 * Math.min(1, hit / Math.max(1, Math.min(p.areas.length, focus || 1)));
    }
    return Math.round((score / weight) * 100);
  }

  private toColumn(item: CompareItem, res: any, prefs: Prefs | null): Column {
    const r = res?.result ?? (res?.grantTitle ? res : null);
    const view = r ? mapDetail({ result: r }) : null;
    const focusList: any[] = r?.grantFocusAreas ?? [];
    const areas = uniq(focusList.map((f) => f.subIssueName || f.issueName));
    const issues = uniq(focusList.flatMap((f) => [f.issueName, f.subIssueName]));

    let states = uniq((r?.grantStates ?? []).map((s: any) => s.stateName));
    if (!states.length)
      states = uniq(
        String(r?.statestring ?? '')
          .replace(/\[/g, '')
          .split(/\]-?/),
      );
    if (
      String(r?.stcttype ?? '')
        .toUpperCase()
        .includes('ALL STATES') ||
      states.length >= 50
    ) {
      states = ['All States'];
    }

    const counties = uniq((r?.grantCounties ?? []).map((c: any) => c.countyName || c.name));
    const html: string = r?.grantContent ?? '';
    const percent = r ? this.matchPercent(prefs, states, issues, areas.length) : null;
    const eligible = view?.eligibility?.length ? view.eligibility : this.section(html, /eligib/i);
    const bookmarkId = Number(r?.favoriteId ?? r?.bookmarkId ?? 0) || 0;

    return {
      slug: item.slug,
      title: String(r?.grantTitle ?? item.title).trim(),
      donor: r?.donorAgency ?? (r ? '' : 'Could not load this grant'),
      image: String(r?.grantLogoImage ?? '').trim() || FALLBACK_IMG,
      website: r?.linkUrl ?? '',
      grantId: Number(r?.grantIndex) || 0,
      bookmarkId,
      saved: !!r?.isFavorite || bookmarkId > 0,
      percent,
      cells: {
        match: [percent === null ? 'Not available' : `${percent}%`],
        amount: [r?.grantSize || 'Not available'],
        deadline: [r?.onGoingGrants === 1 ? 'Ongoing' : this.date(r?.deadLineDate)],
        type: [r?.grantType || 'Grant'],
        eligible: uniq(eligible),
        areas,
        states,
        counties,
      },
    };
  }

  /* ---------- API ke HTML content se text nikalna ---------- */
  private section(html: string, heading: RegExp): string[] {
    const nodes = Array.from(
      new DOMParser()
        .parseFromString(html, 'text/html')
        .body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li'),
    );
    const text = (n: Element) => (n.textContent ?? '').trim();
    const start = nodes.findIndex(
      (n) => n.tagName !== 'LI' && text(n).length < 80 && heading.test(text(n)),
    );
    if (start < 0) return [];

    const out: string[] = [];
    for (const n of nodes.slice(start + 1)) {
      if (n.tagName.startsWith('H') || out.length === 4) break;
      if (text(n)) out.push(text(n));
    }
    return out;
  }

  private date(v: unknown): string {
    const d = new Date(String(v ?? ''));
    return isNaN(d.getTime())
      ? 'Not available'
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /* ---------- Actions ---------- */
  onImgError(ev: Event): void {
    const img = ev.target as HTMLImageElement;
    if (!img.src.endsWith(FALLBACK_IMG)) img.src = FALLBACK_IMG;
  }

  remove(slug: string): void {
    this.compare.remove(slug);
    this.columns.update((l) => l.filter((c) => c.slug !== slug));
  }

  clearAll(): void {
    this.compare.clear();
    this.columns.set([]);
  }

  view(c: Column): void {
    this.router.navigate(['/grant', c.slug]);
  }

  toggleSave(c: Column): void {
    if (this.busy.has(c.slug)) return;
    if (!this.memberId || !c.grantId) {
      this.noti.error('Please log in to save grants.');
      return;
    }
    if (c.saved && !c.bookmarkId) {
      this.noti.error('Please refresh the page and try again.');
      return;
    }

    const body = {
      memberId: this.memberId,
      bookmarkId: c.saved ? c.bookmarkId : 0,
      referenceId: c.grantId,
      recordType: RECORD_TYPE,
    };
    const req$: Observable<any> = c.saved
      ? this.api.removeBookmark(body)
      : this.api.addBookmark(body);

    const saved = !c.saved;
    this.busy.add(c.slug);

    req$
      .pipe(
        catchError(() => of(null)),
        switchMap((res) => {
          if (res?.successCode !== 1) return of({ res, bookmarkId: 0 });
          this.api.clearCache();
          const id = Number(res.result?.favoriteId ?? res.result?.bookmarkId) || 0;
          // Id nahi mili: detail API se lo, taaki remove chal sake
          const id$ = !saved || id ? of(id) : this.fetchBookmarkId(c.slug);
          return id$.pipe(map((bookmarkId) => ({ res, bookmarkId })));
        }),
        finalize(() => this.busy.delete(c.slug)),
      )
      .subscribe(({ res, bookmarkId }) => {
        if (res?.successCode !== 1) {
          this.noti.error(res?.message || 'Something went wrong. Please try again.');
          return;
        }
        this.columns.update((l) =>
          l.map((x) =>
            x.slug === c.slug ? { ...x, saved, bookmarkId: saved ? bookmarkId : 0 } : x,
          ),
        );
        this.noti.success(res.message || (saved ? 'Saved' : 'Removed'));
      });
  }

  private fetchBookmarkId(slug: string): Observable<number> {
    return this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(
        map((res) => {
          const r = res?.result ?? res;
          return Number(r?.favoriteId ?? r?.bookmarkId) || 0;
        }),
        catchError(() => of(0)),
      );
  }

  // Excel file: chaudi columns, wrap text, har point alag line par
  exportExcel(): void {
    const cols = this.columns();
    const cell = (text: string, style: number): XlsxCell => ({ text, style });
    const line = (label: string, values: string[], style: number = XlsxStyle.text) => [
      cell(label, XlsxStyle.label),
      ...values.map((v) => cell(v || 'Not specified', style)),
    ];
    const valueOf = (c: Column, r: Row): string => {
      const list = c.cells[r.key];
      if (r.kind === 'list') return list.map((x) => `• ${x}`).join('\n') || 'Check guidelines';
      return list.join(r.kind === 'chips' ? ', ' : ' ');
    };

    const data = buildXlsx({
      name: 'Grant Comparison',
      // Excel ki row 409pt se lambi nahi hoti: text bahut lamba ho to column chauda karo, warna kat jayega
      widths: [
        24,
        ...cols.map((c) => Math.min(120, Math.max(52, Math.ceil(c.cells.eligible.join('').length / 16)))),
      ],
      freezeRows: 4,
      rows: [
        [cell('Grant Comparison', XlsxStyle.title)],
        [cell(`GrantsforUS  |  Exported on ${this.date(new Date())}`, XlsxStyle.note)],
        [],
        [cell('Field', XlsxStyle.head), ...cols.map((c) => cell(c.title, XlsxStyle.head))],
        line('Funder', cols.map((c) => c.donor), XlsxStyle.strong),
        ...this.rows.map((r) =>
          line(
            r.label,
            cols.map((c) => valueOf(c, r)),
            r.kind === 'money' || r.kind === 'date' ? XlsxStyle.strong : XlsxStyle.text,
          ),
        ),
        line('Official Website', cols.map((c) => c.website)),
      ],
    });

    const url = URL.createObjectURL(new Blob([data], { type: XLSX_TYPE }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'grant-comparison.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  }
}
