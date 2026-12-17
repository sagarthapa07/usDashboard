import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { ActivityService, num } from '../../core/activity.service';
import { CompareService } from '../../core/compare';
import { friendlyUrl } from '../../core/grant-utils';
import {
  Observable,
  auditTime,
  catchError,
  forkJoin,
  fromEvent,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import {
  AddBookmarkRequest,
  GrantDetail,
  RelatedGrant,
  RemoveBookmarkRequest,
} from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { NotiPopupService } from '../../core/notipopup';

// Image na aaye ya toot jaye to ye dikhegi (dashboard jaisa hi path)
const FALLBACK_IMG = 'png/grant-default.png';

type RailKey = 'state' | 'thematic';
type SideKey = 'focus' | 'counties' | 'states';

// Grant Alert ke hisab se match ka result
interface AlertMatch {
  percent: number;
  level: 'high' | 'mid' | 'low';
  label: string;
  matchedStates: string[];
  matchedAreas: string[];
  stateTotal: number; // user ne kitne states chune
  areaTotal: number; // user ne kitne areas chune
}

// Page ka data: GrantDetail + API ka original HTML content
interface GrantDetailVM extends GrantDetail {
  contentHtml: string;
}

@Component({
  selector: 'app-grant-details',
  imports: [DatePipe],
  templateUrl: './grant-details.html',
  styleUrl: './grant-details.scss',
})
export class GrantDetails {
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private host = inject(ElementRef<HTMLElement>);
  compare = inject(CompareService);
  private activity = inject(ActivityService);

  // Numeric memberId (auth se, nahi mila to cookie key decrypt karke)
  private memberId = 0;

  /* =====================================================
     DATA
     ===================================================== */
  detail: GrantDetailVM | null = null;
  loading = true;
  errorMsg = '';
  private slug = '';

  // true = API wali image load nahi hui, ab default image dikhao
  private imgFailed = false;

  /* =====================================================
     CAROUSEL STATE
     ===================================================== */
  perPage = 4;
  page: Record<RailKey, number> = { state: 0, thematic: 0 };

  /* =====================================================
     SIDEBAR CARDS (focus / counties / states) + SEARCH
     ===================================================== */
  // Itne se zyada items hone par hi search icon dikhega
  readonly searchMinItems = 7;

  readonly sideSections: {
    key: SideKey;
    title: string;
    icon: string;
    checks: boolean; // true = check icon wale chips
  }[] = [
    { key: 'focus', title: 'Focus Area(s) of Interest', icon: 'bi-bullseye', checks: true },
    { key: 'counties', title: 'Focus County(ies)', icon: 'bi-geo-alt', checks: false },
    { key: 'states', title: 'Focus State(s)', icon: 'bi-map', checks: false },
  ];

  searchOpen: Record<SideKey, boolean> = { focus: false, counties: false, states: false };
  searchText: Record<SideKey, string> = { focus: '', counties: '', states: '' };

  /* =====================================================
     ACTIONS STATE
     ===================================================== */
  /* ---------- ALERT MATCH ---------- */
  // idle = memberId nahi | loading | none = alert set nahi | ready | error
  alertState: 'idle' | 'loading' | 'none' | 'ready' | 'error' = 'idle';
  alertMatch: AlertMatch | null = null;
  private alertPrefs: { states: string[]; areas: string[] } | null = null;
  private grantIssueNames: string[] = []; // grant ke issue + sub-issue naam (lowercase)

  copied = false;
  saved = false;
  saving = false; // API chal rahi ho to button disable

  // Bookmark state
  private bookmarkId = 0; // favoriteId (0 = saved nahi)
  private referenceId = 0; // grant id
  private recordType = 'Funding opportunity';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: Api,
    private cdr: ChangeDetectorRef,
    private auth: Auth,
    private noti: NotiPopupService,
  ) {
    this.updatePerPage();

    // Slug badalte hi: reset -> memberId resolve -> data load
    this.route.paramMap
      .pipe(
        tap((p) => {
          this.slug = p.get('id') ?? '';
          this.page = { state: 0, thematic: 0 };
          this.copied = false;
          this.saved = false;
          this.bookmarkId = 0;
          this.referenceId = 0;
          this.saving = false;
          this.imgFailed = false;
          this.alertMatch = null;
          this.alertState = 'idle';
          this.searchOpen = { focus: false, counties: false, states: false };
          this.searchText = { focus: '', counties: '', states: '' };
          if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
        }),
        switchMap(() => this.resolveMemberId()),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.load());

    if (this.isBrowser) {
      fromEvent(window, 'scroll')
        .pipe(auditTime(200), takeUntilDestroyed())
        .subscribe(() => this.savePlace(window.scrollY));
    }
  }

  /* =====================================================
     RECENTLY VIEWED + CONTINUE WHERE YOU LEFT OFF
     ===================================================== */
  private get pageUrl(): string {
    return `/grant/${encodeURIComponent(this.slug)}`;
  }

  // Grant ka data aa gaya: history me daalo, aur Continue se aaye ho to purani jagah par le jao
  private opened(): void {
    const d = this.detail;
    if (!d) return;
    this.activity.viewed({ id: d.id, title: d.title, type: 'grant', url: this.pageUrl });

    const back = this.activity.resume('grant', this.route);
    const y = back?.['slug'] === this.slug ? num(back['y'], 0, 1_000_000, 0) : 0;
    this.savePlace(y);
    if (y) setTimeout(() => this.activity.restoreScroll(y));
  }

  private savePlace(y: number): void {
    if (!this.detail) return;
    this.activity.remember('grant', {
      url: this.pageUrl,
      detail: this.detail.title,
      note: '',
      state: { slug: this.slug, y: Math.round(y) },
    });
  }

  /* =====================================================
     MEMBER ID
     ===================================================== */
  private resolveMemberId(): Observable<number> {
    if (!this.isBrowser) return of(0);
    if (this.memberId) return of(this.memberId);

    const fromAuth = this.auth.getMemberId();
    if (fromAuth) {
      this.memberId = fromAuth;
      return of(fromAuth);
    }

    const key = this.auth.getMemberKey();
    if (!key) return of(0);

    return this.api.decryptData(key).pipe(
      map((res) => Number(res?.data) || 0),
      tap((id) => {
        if (id) this.memberId = id;
      }),
      catchError(() => of(0)),
    );
  }

  /* =====================================================
     DETAIL API
     ===================================================== */
  load(): void {
    if (!this.isBrowser) return;

    const slug = this.slug;
    this.detail = null;
    this.errorMsg = '';
    this.imgFailed = false;

    if (!slug) {
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    // Latest page se detail pehle aa chuki ho to API mat chalao
    const cached = this.api.peekGrantDetail(slug);
    if (cached) {
      try {
        this.detail = this.mapDetail(cached, slug);
      } catch (e) {
        console.error('Grant detail map error:', e, cached);
        this.detail = null;
      }
      this.loading = false;
      this.opened();
      this.loadAlertMatch();
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .subscribe({
        next: (res: any) => {
          if (slug !== this.slug) return;

          try {
            this.detail = this.mapDetail(res, slug);
          } catch (e) {
            console.error('Grant detail map error:', e, res);
            this.detail = null;
          }
          this.loading = false;
          this.opened();
          this.loadAlertMatch();
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Grant detail API error:', err);
          if (slug !== this.slug) return;
          this.detail = null;
          this.errorMsg = `HTTP ${err?.status ?? ''} ${err?.message ?? ''}`;
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  private mapDetail(res: any, slug: string): GrantDetailVM | null {
    const r = res?.result ?? (res?.grantTitle ? res : null);
    if (!r) return null;

    const contentHtml: string = r.grantContent ?? '';
    const intro = (r.shortIntro ?? '').trim() || this.stripHtml(contentHtml).slice(0, 300);

    const focusAreas = [
      ...new Set(
        (r.grantFocusAreas ?? [])
          .map((f: any) => (f.subIssueName || f.issueName || '').trim())
          .filter(Boolean) as string[],
      ),
    ];

    const counties = [
      ...new Set(
        (r.grantCounties ?? [])
          .map((c: any) => (c.countyName || c.name || '').trim())
          .filter(Boolean) as string[],
      ),
    ];

    let states: string[] = (r.grantStates ?? []).map((s: any) => s.stateName).filter(Boolean);
    if (!states.length) {
      states = (r.statestring ?? '')
        .split(']-[')
        .map((s: string) => s.replace(/[\[\]]/g, '').trim())
        .filter(Boolean);
    }
    if ((r.stcttype ?? '').toUpperCase().includes('ALL STATES') || states.length >= 50) {
      states = ['All States'];
    }

    const duration = /not mentioned/i.test(r.grantDuration ?? '')
      ? 'Not mentioned'
      : r.grantDuration || 'Not mentioned';

    // ---- Bookmark info (Latest page jaise same field names) ----
    this.referenceId = Number(r.grantIndex ?? r.referenceId ?? r.grantId ?? r.id ?? 0) || 0;
    this.recordType = (r.recordType ?? '').trim() || 'Funding opportunity';

    // ⚠️ favoriteId ka field naam apne real response se confirm karo
    const favId = Number(r.favoriteId ?? r.bookmarkId ?? r.favorite?.id ?? 0) || 0;
    this.bookmarkId = favId;
    this.saved =
      r.isFavorite === true ||
      r.isFavorite === 1 ||
      r.isBookmarked === true ||
      r.isBookmarked === 1 ||
      favId > 0;

    // Alert match ke liye: grant ke saare issue + sub-issue naam
    this.grantIssueNames = [
      ...new Set(
        ((r.grantFocusAreas ?? []) as any[])
          .flatMap((f: any) => [f.issueName, f.subIssueName])
          .map((x: any) => this.norm(x))
          .filter(Boolean),
      ),
    ];

    return {
      id: String(r.grantIndex ?? slug),
      title: (r.grantTitle ?? '').trim(),
      shortTitle: (r.grantTitle ?? '').trim(),
      intro,
      image: r.grantLogoImage ?? '',
      posted: this.toIso(r.postDate ?? ''),
      deadline: r.onGoingGrants === 1 ? '' : this.toIso(r.deadLineDate ?? ''),
      grantSize: r.grantSize || 'Not Available',
      duration,
      donor: (r.donorAgency ?? '').trim(),
      category: r.grantType || 'Grant',
      overview: [],
      focusAreas,
      counties,
      states,
      websiteUrl: r.linkUrl ?? '',
      relatedState: [], // TODO: related API aane par
      relatedThematic: [], // TODO: related API aane par
      contentHtml,
    };
  }

  /* =====================================================
     HERO IMAGE (fallback)
     ===================================================== */
  // Image khali / "null" / "undefined" ho, ya load fail ho chuki ho to default image
  get heroImage(): string {
    if (this.imgFailed) return FALLBACK_IMG;
    const raw = String(this.detail?.image ?? '').trim();
    const bad = !raw || ['null', 'undefined'].includes(raw.toLowerCase());
    return bad ? FALLBACK_IMG : raw;
  }

  // Image load na ho (403 / 404) to default lagao. Default bhi fail ho to dobara nahi chalta (loop nahi).
  onImgError(): void {
    if (this.imgFailed) return;
    this.imgFailed = true;
    this.cdr.markForCheck();
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // "November 13, 2026" -> "2026-11-13"
  private toIso(text: string): string {
    const d = new Date(`${text} 12:00:00`);
    if (isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  /* =====================================================
     SIDEBAR helpers (search icon -> input)
     ===================================================== */
  itemsOf(key: SideKey): string[] {
    const d = this.detail;
    if (!d) return [];
    return key === 'focus' ? d.focusAreas : key === 'counties' ? d.counties : d.states;
  }

  hasSearch(key: SideKey): boolean {
    return this.itemsOf(key).length > this.searchMinItems;
  }

  filteredOf(key: SideKey): string[] {
    const list = this.itemsOf(key);
    const q = this.searchText[key].trim().toLowerCase();
    return q ? list.filter((x) => x.toLowerCase().includes(q)) : list;
  }

  openSearch(key: SideKey): void {
    this.searchOpen[key] = true;
    // input render hone ke baad focus
    setTimeout(() => {
      const el = this.host.nativeElement.querySelector(
        `input[data-key="${key}"]`,
      ) as HTMLInputElement | null;
      el?.focus();
    }, 0);
  }

  closeSearch(key: SideKey): void {
    this.searchOpen[key] = false;
    this.searchText[key] = '';
  }

  onSideSearch(key: SideKey, value: string): void {
    this.searchText[key] = value;
  }

  /* =====================================================
     ALERT MATCH (Grant Alert me chune states + areas se compare)
     Weight: States 40% + Areas 60%
     ===================================================== */
  private norm(x: unknown): string {
    return String(x ?? '')
      .trim()
      .toLowerCase();
  }

  private loadAlertMatch(): void {
    if (!this.isBrowser || !this.detail) return;

    if (!this.memberId) {
      console.warn('Alert match skipped: memberId nahi mila (auth.getMemberId / cookie decrypt)');
      this.alertState = 'idle';
      this.alertMatch = null;
      this.cdr.markForCheck();
      return;
    }

    // Alert settings ek baar aa gayi to dobara API nahi
    if (this.alertPrefs) {
      this.computeAlertMatch();
      return;
    }

    const slug = this.slug;
    this.alertState = 'loading';
    this.cdr.markForCheck();

    forkJoin({
      states: this.api.getAlertStates(this.memberId).pipe(catchError(() => of(null))),
      areas: this.api.getAlertAreas(this.memberId).pipe(catchError(() => of(null))),
    }).subscribe(({ states, areas }) => {
      if (slug !== this.slug) return;

      if (!states && !areas) {
        this.alertState = 'error';
        this.cdr.markForCheck();
        return;
      }

      // GetAlertStates -> { fundingStates: [{ id, state }] }
      // GetAlertAreas  -> { fundingIssues: [{ id, issue }] }
      this.alertPrefs = {
        states: this.pickNames(states, 'fundingStates', ['state', 'stateName', 'name']),
        areas: this.pickNames(areas, 'fundingIssues', ['issue', 'issueName', 'name']),
      };
      this.computeAlertMatch();
    });
  }

  // listKey wala array lo (na mile to koi bhi array), usme se naam nikalo
  private pickNames(res: any, listKey: string, keys: string[]): string[] {
    const list: any[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.[listKey])
        ? res[listKey]
        : Array.isArray(res?.result)
          ? res.result
          : ((Object.values(res ?? {}).find((v) => Array.isArray(v)) as any[]) ?? []);

    const names = list
      .map((i) => (typeof i === 'string' ? i : keys.map((k) => i?.[k]).find(Boolean)))
      .map((x) => String(x ?? '').trim())
      .filter(Boolean);

    return [...new Set(names)];
  }

  private computeAlertMatch(): void {
    const prefs = this.alertPrefs;
    const d = this.detail;
    if (!prefs || !d) return;

    if (!prefs.states.length && !prefs.areas.length) {
      this.alertState = 'none';
      this.alertMatch = null;
      this.cdr.markForCheck();
      return;
    }

    let score = 0;
    let weight = 0;
    let matchedStates: string[] = [];
    let matchedAreas: string[] = [];

    // ---- States (40) ----
    if (prefs.states.length) {
      const allStates = d.states.some((s) => /all states/i.test(s));
      matchedStates = allStates
        ? ['All States']
        : prefs.states.filter((p) => d.states.some((s) => this.norm(s) === this.norm(p)));
      weight += 40;
      if (matchedStates.length) score += 40;
    }

    // ---- Areas (60) ----
    if (prefs.areas.length) {
      const grantSet = new Set(this.grantIssueNames);
      matchedAreas = prefs.areas.filter((a) => grantSet.has(this.norm(a)));
      const denom = Math.max(1, Math.min(prefs.areas.length, d.focusAreas.length || 1));
      weight += 60;
      score += 60 * Math.min(1, matchedAreas.length / denom);
    }

    const percent = weight ? Math.round((score / weight) * 100) : 0;
    const level = percent >= 75 ? 'high' : percent >= 40 ? 'mid' : 'low';

    this.alertMatch = {
      percent,
      level,
      label: level === 'high' ? 'Strong match' : level === 'mid' ? 'Partial match' : 'Low match',
      matchedStates,
      matchedAreas,
      stateTotal: prefs.states.length,
      areaTotal: prefs.areas.length,
    };
    this.alertState = 'ready';
    this.cdr.markForCheck();
  }

  /* =====================================================
     CAROUSEL helpers
     ===================================================== */
  @HostListener('window:resize')
  updatePerPage(): void {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1400;
    this.perPage = w > 1280 ? 4 : w > 900 ? 3 : w > 600 ? 2 : 1;

    (['state', 'thematic'] as RailKey[]).forEach((k) => {
      this.page[k] = Math.min(this.page[k], this.pageCount(k) - 1);
    });
  }

  private items(key: RailKey): RelatedGrant[] {
    if (!this.detail) return [];
    return key === 'state' ? this.detail.relatedState : this.detail.relatedThematic;
  }

  visible(key: RailKey): RelatedGrant[] {
    const start = this.page[key] * this.perPage;
    return this.items(key).slice(start, start + this.perPage);
  }

  pageCount(key: RailKey): number {
    return Math.max(1, Math.ceil(this.items(key).length / this.perPage));
  }

  dots(key: RailKey): number[] {
    return Array.from({ length: this.pageCount(key) }, (_, i) => i);
  }

  prev(key: RailKey): void {
    const n = this.pageCount(key);
    this.page[key] = (this.page[key] - 1 + n) % n;
  }

  next(key: RailKey): void {
    const n = this.pageCount(key);
    this.page[key] = (this.page[key] + 1) % n;
  }

  goTo(key: RailKey, i: number): void {
    this.page[key] = i;
  }

  openRelated(r: RelatedGrant): void {
    this.router.navigate(['/grant', String(r.id)]);
  }

  /* =====================================================
     ACTIONS
     ===================================================== */
  visitWebsite(): void {
    const url = this.detail?.websiteUrl;
    if (!url) {
      console.log('Official website link nahi hai');
      return;
    }
    window.open(url, '_blank', 'noopener');
  }

  copyUrl(): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    navigator.clipboard.writeText(window.location.href).then(() => {
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    });
  }

  setAlert(): void {
    console.log('Set grant alert:', this.detail?.id); // TODO: alert API
  }

  /* ---------- SAVE / REMOVE (Premium/AddBookmark, Premium/RemoveBookmark) ---------- */
  private addPayload(): AddBookmarkRequest {
    return {
      memberId: this.memberId,
      bookmarkId: 0,
      referenceId: this.referenceId,
      recordType: this.recordType,
    };
  }

  private removePayload(): RemoveBookmarkRequest {
    return {
      bookmarkId: this.bookmarkId,
      referenceId: this.referenceId,
      memberId: this.memberId,
      recordType: this.recordType,
    };
  }

  toggleSave(): void {
    if (!this.detail || this.saving) return;

    if (!this.memberId) {
      this.noti.error('Please log in to save grants.');
      return;
    }
    if (!this.referenceId) {
      console.error('referenceId nahi mili, bookmark nahi ho sakta');
      this.noti.error('Could not save this grant. Please try again.');
      return;
    }

    if (this.saved) this.removeGrant();
    else this.saveGrant();
  }

  private saveGrant(): void {
    const slug = this.slug;

    this.saving = true;
    this.saved = true; // turant UI update, fail hua to wapas
    this.cdr.markForCheck();

    this.api.addBookmark(this.addPayload()).subscribe({
      next: (res) => {
        if (slug !== this.slug) return;
        this.saving = false;

        if (res?.successCode === 1) {
          this.bookmarkId = Number(res.result?.favoriteId ?? 0) || 0;
          this.api.patchGrantDetailCache(slug, {
            isFavorite: true,
            isBookmarked: true,
            favoriteId: this.bookmarkId,
            bookmarkId: this.bookmarkId,
          });
          this.noti.success(res.message || 'Saved successfully');
        } else {
          this.saved = false;
          this.noti.error(res?.message || 'Could not save this grant. Please try again.');
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Bookmark add error:', err);
        if (slug !== this.slug) return;
        this.saved = false;
        this.saving = false;
        this.noti.error('Could not save this grant. Please try again.');
        this.cdr.markForCheck();
      },
    });
  }

  private removeGrant(): void {
    const slug = this.slug;

    // Remove ke liye asli favoriteId chahiye
    if (!this.bookmarkId) {
      console.error('favoriteId nahi mili, remove nahi ho sakta');
      this.noti.error('Could not remove this grant. Please refresh the page and try again.');
      return;
    }

    this.saving = true;
    this.saved = false; // turant UI update, fail hua to wapas
    this.cdr.markForCheck();

    this.api.removeBookmark(this.removePayload()).subscribe({
      next: (res) => {
        if (slug !== this.slug) return;
        this.saving = false;

        if (res?.successCode === 1) {
          this.bookmarkId = 0;
          this.api.patchGrantDetailCache(slug, {
            isFavorite: false,
            isBookmarked: false,
            favoriteId: 0,
            bookmarkId: 0,
          });
          this.noti.success(res.message || 'Removed successfully');
        } else {
          this.saved = true;
          this.noti.error(res?.message || 'Could not remove this grant. Please try again.');
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Bookmark remove error:', err);
        if (slug !== this.slug) return;
        this.saved = true;
        this.saving = false;
        this.noti.error('Could not remove this grant. Please try again.');
        this.cdr.markForCheck();
      },
    });
  }

  // Latest page wala hi slug format, taaki same grant do baar add na ho
  get compareSlug(): string {
    return friendlyUrl(this.slug) || this.slug;
  }

  toggleCompare(): void {
    if (!this.detail) return;
    const result = this.compare.toggle({ slug: this.compareSlug, title: this.detail.title });
    if (result === 'full') this.noti.error('You can compare up to 3 grants.');
  }

  openCompare(): void {
    this.router.navigate(['/compare']);
  }
  
  goBack(): void {
    this.router.navigateByUrl('/latest');
  }
}
