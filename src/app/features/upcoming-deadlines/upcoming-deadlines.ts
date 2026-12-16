import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  PLATFORM_ID,
  inject,
  isDevMode,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { Observable, Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import { DropdownItem, GrantCardData, GrantDetailView, Urgency } from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { daysBetween, fmt, friendlyUrl, mapDetail, parse, todayStr } from '../../core/grant-utils';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';
import { DatePicker } from '../../shared/date-picker/date-picker';

// Filter bar ki values
interface UpcomingFilter {
  state: DropdownItem[];
  area: DropdownItem[];
  from: string; // Deadline From
  to: string; // Deadline To
}

// Is page ke apne sort options
type UpcomingSort = 'due' | 'late' | 'new';

// Naye API ko ye platform / viewType chahiye
const API_PLATFORM = 'US-DASHBOARD';
const API_VIEW_TYPE = 'Local';

// Post date ke itne din ke andar ho to "NEW" badge
const NEW_DAYS = 7;

@Component({
  selector: 'app-upcoming-deadlines',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, FilterDropdown, DatePicker, CompareButton],
  templateUrl: './upcoming-deadlines.html',
  styleUrl: './upcoming-deadlines.scss',
})
export class UpcomingDeadline implements OnInit {
  constructor(
    private router: Router,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);

  // TODO: user ka IP kahin se lena (production se pehle zaroor badlo)
  private readonly userIp = '115.247.76.82';

  // Cookie se (login ke time save hua). ngOnInit me ek baar field me rakhte hain,
  // taaki decrypt / cookie read har change detection me na ho.
  private memberId = 0; // numeric id -> list + detail + bookmark API
  private memberKey = ''; // encrypted key (sirf memberId resolve karne ke fallback me kaam aata hai)

  /* =====================================================
     STATIC DATA
     ===================================================== */
  sortOptions: { key: UpcomingSort; label: string }[] = [
    { key: 'due', label: 'Deadline: soonest' },
    { key: 'late', label: 'Deadline: latest' },
    { key: 'new', label: 'Newest first' },
  ];

  // "Closing within" chips. days = 0 ka matlab "All upcoming"
  windows: { days: number; label: string }[] = [
    { days: 7, label: '7 days' },
    { days: 15, label: '15 days' },
    { days: 30, label: '30 days' },
    { days: 60, label: '60 days' },
    { days: 0, label: 'All upcoming' },
  ];

  // US ki aaj ki date (field hai, loadGrants me refresh hoti hai)
  today: string = todayStr();

  /* =====================================================
     LIST STATE
     ===================================================== */
  cards: GrantCardData[] = [];
  // cards ka sorted copy (template isi ko use karta hai). Sort ek baar hota hai,
  // har change detection me nahi.
  pagedCards: GrantCardData[] = [];
  totalItems = 0;
  // true se start, taaki SSR par "No upcoming grants" empty state flash na ho
  loading = true;
  error = '';

  // Purani list request cancel karne ke liye
  private listSub?: Subscription;

  /* =====================================================
     PAGE KI STATE
     ===================================================== */
  draft: UpcomingFilter = { state: [], area: [], from: '', to: '' };
  applied: UpcomingFilter = { state: [], area: [], from: '', to: '' };

  activeWindow = 0; // abhi kaun sa chip selected hai
  sortKey: UpcomingSort = 'due';
  currentPage = 1;
  pageSize = 10;

  /* =====================================================
     SELECTION + DETAIL
     ===================================================== */
  selectedId: number | string | null = null;
  detail: GrantDetailView | null = null;
  // Focus areas detail response se alag nikalte hain (grant-utils ke mapDetail me nahi hain)
  focusAreas: string[] = [];
  detailLoading = false;
  detailError = false;
  detailErrMsg = ''; // sirf dev build me bharta hai (isDevMode), production me khali
  private detailCache = new Map<number | string, GrantDetailView>();
  private focusCache = new Map<number | string, string[]>();

  // "Remind me" dabaye hue grants (abhi sirf local, API nahi hai)
  reminders = new Set<number | string>();

  // Mobile state (template / CSS me use hota hai)
  filtersOpen = false;
  detailOpen = false;
  private listScroll = 0;

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) STATE
     ===================================================== */
  // Jin grants ki save/remove request abhi chal rahi hai (double click na ho)
  private saving = new Set<number | string>();

  // grant id -> favoriteId. Remove isi se hota hai.
  private favoriteIds = new Map<number | string, number>();

  // Server se pata chali favorite state (id -> true/false).
  private favKnown = new Map<number | string, boolean>();

  // Jin grants ka favorite-state / favoriteId re-fetch chal raha hai
  private refreshing = new Set<number | string>();

  ngOnInit(): void {
    if (this.isBrowser) {
      this.memberKey = this.auth.getMemberKey();

      // memberId pehle resolve hoga, phir list load
      // (taaki list API ko plain memberId jaye aur Saved status sahi aaye)
      this.resolveMemberId()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.loadGrants());
    }
  }

  /* =====================================================
     MEMBER ID (number) - auth se, nahi mila to cookie key decrypt karke
     ===================================================== */
  private resolveMemberId(): Observable<number> {
    if (this.memberId) return of(this.memberId);

    const fromAuth = this.auth.getMemberId();
    if (fromAuth) {
      this.memberId = fromAuth;
      return of(fromAuth);
    }

    const key = this.memberKey || this.auth.getMemberKey();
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
     NAYE API KA RESPONSE -> CARD
     Response item: grantIndex, grantTitle, postDate, deadLineDate, grantType,
     grantSize, donorAgency, grantLogoImage, shortIntro, friendlyUrltext
     ===================================================== */
  private p2(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  // "December 09, 2026" -> "2026-12-09". Galat ho to ''
  private toIso(v: unknown): string {
    const d = new Date(String(v ?? '').trim());
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${this.p2(d.getMonth() + 1)}-${this.p2(d.getDate())}`;
  }

  private isRecent(iso: string): boolean {
    if (!iso) return false;
    const ms = Date.now() - new Date(iso).getTime();
    return !isNaN(ms) && ms >= 0 && ms <= NEW_DAYS * 86400000;
  }

  private mapCard(r: any): GrantCardData {
    const posted = this.toIso(r.postDate);
    return {
      id: r.grantIndex,
      title: String(r.grantTitle ?? '').trim(),
      url: r.friendlyUrltext ?? '',
      deadline: this.toIso(r.deadLineDate),
      posted,
      donor: r.donorAgency ?? '',
      amount: r.grantSize ?? '',
      type: r.grantType ?? 'Grant',
      category: r.grantType ?? 'Grant',
      state: 'United States', // naye list response me state nahi aati
      description: String(r.shortIntro ?? '').trim(),
      image: r.grantLogoImage ?? '',
      isNew: this.isRecent(posted),
      isFav: false,
    } as unknown as GrantCardData;
  }

  /* =====================================================
     LIST API
     Request : { pageIndex, pageSize, memberId:"36", Platform, UserIP, ViewType,
                 states:["Alabama",..], issues:["Arts & Culture",..], fromDate, toDate }
     Response: { successCode: 1, item1: [...grants], item2: total }
     ===================================================== */
  loadGrants(): void {
    // Purani request cancel (page / filter jaldi badalne par purana response overwrite na kare)
    this.listSub?.unsubscribe();

    const f = this.applied;
    const useWindow = this.activeWindow > 0;

    this.today = todayStr();
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    this.listSub = this.resolveMemberId()
      .pipe(
        switchMap((memberId) => {
          const payload: any = {
            pageIndex: this.currentPage,
            pageSize: this.pageSize,
            memberId: memberId ? String(memberId) : '',
            Platform: API_PLATFORM,
            UserIP: this.userIp,
            ViewType: API_VIEW_TYPE,
            // Sirf names ka array (id nahi jati)
            states: f.state.map((s) => s.name),
            issues: f.area.map((a) => a.name),
            // Chip chuna hai to aaj (US date) se N din ke andar, nahi to Deadline From / To
            fromDate: useWindow ? this.dateOffset(0) : f.from || null,
            toDate: useWindow ? this.dateOffset(this.activeWindow) : f.to || null,
          };
          return this.api.getUpcomingGrants(payload);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res: any) => {
          if (res?.successCode !== 1) {
            this.cards = [];
            this.pagedCards = [];
            this.totalItems = 0;
            this.selectedId = null;
            this.detail = null;
            this.focusAreas = [];
            this.error = res?.message || 'Could not load grants. Please try again.';
            this.loading = false;
            this.cdr.markForCheck();
            return;
          }

          const list: any[] = res?.item1 ?? [];

          // Favorite state: pehle server se jo pata chali, nahi to is session ki saved
          this.cards = list.map((r) => {
            const card = this.mapCard(r);
            card.isFav = this.favKnown.get(card.id) ?? this.favoriteIds.has(card.id);
            return card;
          });
          this.sortCards();

          // item2 = total records
          this.totalItems = Number(res?.item2) || 0;
          this.loading = false;

          // Naye page par pehli grant select
          this.selectedId = this.pagedCards[0]?.id ?? null;
          this.detail = null;
          this.focusAreas = [];
          this.detailError = false;
          this.detailErrMsg = '';

          // Mobile par detail panel dikhta hi nahi (tap par seedha details page khulta hai),
          // to extra API call mat karo.
          if (!this.isMobile) this.loadDetail(this.selected);
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Upcoming API error:', err);
          this.cards = [];
          this.pagedCards = [];
          this.totalItems = 0;
          this.selectedId = null;
          this.detail = null;
          this.focusAreas = [];
          this.error = 'Could not load grants. Please try again.';
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  // US ki aaj ki date + N din (YYYY-MM-DD)
  private dateOffset(days: number): string {
    const d = parse(this.today);
    d.setDate(d.getDate() + days);
    return fmt(d);
  }

  /* =====================================================
     DETAIL API
     ===================================================== */
  loadDetail(g: GrantCardData | null): void {
    if (!g || !this.isBrowser) return;

    const cached = this.detailCache.get(g.id);
    if (cached) {
      this.detail = cached;
      this.focusAreas = this.focusCache.get(g.id) ?? [];
      this.detailLoading = false;
      this.detailError = false;
      this.detailErrMsg = '';
      this.cdr.markForCheck();
      return;
    }

    const slug = friendlyUrl(g.url);
    if (!slug) {
      this.detail = null;
      this.focusAreas = [];
      this.detailLoading = false;
      this.detailError = true;
      this.detailErrMsg = this.dbg('friendlyURL empty, g.url = ' + g.url);
      this.cdr.markForCheck();
      return;
    }

    this.detail = null;
    this.focusAreas = [];
    this.detailLoading = true;
    this.detailError = false;
    this.detailErrMsg = '';
    this.cdr.markForCheck();

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          // Favorite state hamesha apply karo (user ne grant badal li ho tab bhi sahi rahe)
          this.applyFavFromDetail(g, res);

          // Beech me user ne dusri grant select kar li to ye response ignore
          if (this.selected?.id !== g.id) {
            this.cdr.markForCheck();
            return;
          }

          try {
            const wrapped = res?.result ? res : res?.grantTitle ? { result: res } : res;
            const view = mapDetail(wrapped);
            if (view) {
              const focus = this.extractFocusAreas(wrapped?.result);
              this.detailCache.set(g.id, view);
              this.focusCache.set(g.id, focus);
              this.detail = view;
              this.focusAreas = focus;
              this.detailError = false;
            } else {
              this.detailError = true;
              this.detailErrMsg = this.dbg(
                'result missing: keys = ' + Object.keys(res ?? {}).join(', '),
              );
            }
          } catch (e: any) {
            console.error('mapDetail crashed:', e);
            this.detailError = true;
            this.detailErrMsg = this.dbg('mapDetail crash: ' + (e?.message ?? e));
          }

          this.detailLoading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Detail API error:', err);
          if (this.selected?.id !== g.id) return;
          this.detailError = true;
          this.detailErrMsg = this.dbg(`HTTP ${err?.status} ${err?.message ?? ''}`);
          this.detailLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  retryDetail(): void {
    this.loadDetail(this.selected);
  }

  // Detail response se focus areas (duplicate hata ke)
  private extractFocusAreas(r: any): string[] {
    const names = (r?.grantFocusAreas ?? [])
      .map((f: any) => (f.subIssueName || f.issueName || '').trim())
      .filter(Boolean) as string[];
    return [...new Set(names)];
  }

  // Debug text sirf dev build me user ko dikhta hai
  private dbg(msg: string): string {
    return isDevMode() ? msg : '';
  }

  /* =====================================================
     FAVORITE SYNC (detail API ke "isFavorite" se)
     ===================================================== */
  // Logged-out user (memberId nahi) ko block nahi karte.
  isFavKnown(g: GrantCardData): boolean {
    return !this.memberId || this.favKnown.has(g.id);
  }

  // Detail API response se isFavorite (+ favoriteId) card par apply karo
  private applyFavFromDetail(g: GrantCardData, raw: any): void {
    // Save/remove chal raha hai: optimistic UI ko mat chhedo
    if (this.saving.has(g.id)) return;

    // Local state (save/remove ya pehle ka response) kisi purane response se zyada bharosemand hai.
    const known = this.favKnown.get(g.id);
    if (known !== undefined) {
      g.isFav = known;
      return;
    }

    const r = raw?.result ?? raw;
    if (!r || typeof r.isFavorite !== 'boolean') return;

    g.isFav = r.isFavorite;
    this.favKnown.set(g.id, r.isFavorite);

    // ⚠️ favoriteId ka field naam apne real response ke hisaab se confirm karo
    const favId = Number(r.favoriteId ?? r.bookmarkId ?? 0);
    if (r.isFavorite && favId) this.favoriteIds.set(g.id, favId);
    if (!r.isFavorite) this.favoriteIds.delete(g.id);
  }

  // Favorite state pata nahi ho (detail API fail hui thi) to click par dobara fetch
  private refreshFav(g: GrantCardData): void {
    if (this.refreshing.has(g.id)) return;
    const slug = friendlyUrl(g.url);
    if (!slug) {
      this.noti.error('Could not check saved status. Please refresh the page.');
      return;
    }

    this.refreshing.add(g.id);
    this.noti.info('Checking saved status, please try again...');

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.refreshing.delete(g.id);
          this.applyFavFromDetail(g, res);
          this.cdr.markForCheck();
        },
        error: () => {
          this.refreshing.delete(g.id);
          this.noti.error('Could not check saved status. Please refresh the page.');
        },
      });
  }

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) API
     ===================================================== */
  // Details panel ka Save button
  toggleSave(g: GrantCardData): void {
    this.toggleBookmark(g);
  }

  // Saved hai to remove, nahi to save
  private toggleBookmark(g: GrantCardData): void {
    if (this.saving.has(g.id)) return; // request chal rahi hai

    // Server se state pata nahi: already-saved grant dobara save na ho jaye
    if (!this.isFavKnown(g)) {
      this.refreshFav(g);
      return;
    }

    if (g.isFav) {
      this.removeGrant(g);
    } else {
      this.saveGrant(g);
    }
  }

  private saveGrant(g: GrantCardData): void {
    if (this.saving.has(g.id)) return;

    this.saving.add(g.id);
    g.isFav = true; // turant UI me saved dikhao
    this.cdr.markForCheck();

    this.resolveMemberId()
      .pipe(
        switchMap((memberId) =>
          memberId
            ? this.api.addBookmark({
                memberId,
                bookmarkId: 0,
                referenceId: Number(g.id),
                recordType: 'Funding opportunity',
              })
            : of(null),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          // null = memberId mila hi nahi (user logged in nahi hai)
          if (res === null) {
            g.isFav = false;
            this.showToast('Please log in to save grants.', true);
          } else if (res.successCode === 1) {
            // Success sirf successCode se maano. favoriteId optional hai:
            // server ne save kar liya ho to UI wapas na palte.
            const favId = res.result?.favoriteId;
            if (favId) this.favoriteIds.set(g.id, favId);
            this.favKnown.set(g.id, true);
            this.api.clearCache(); // details page par purana isFavorite na dikhe
            this.showToast(res.message || 'Saved successfully');
          } else {
            g.isFav = false; // server ne mana kiya to wapas
            this.showToast(res.message || 'Could not save this grant. Please try again.', true);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Bookmark add error:', err);
          this.saving.delete(g.id);
          g.isFav = false; // error aaya to wapas
          this.showToast('Could not save this grant. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  private removeGrant(g: GrantCardData): void {
    const favoriteId = this.favoriteIds.get(g.id);

    // favoriteId nahi mili (save response me nahi aayi thi) to detail API se uthao, phir remove
    if (!favoriteId) {
      this.resolveFavoriteIdThenRemove(g);
      return;
    }

    this.saving.add(g.id);
    g.isFav = false; // turant UI se hatao
    this.cdr.markForCheck();

    this.api
      .removeBookmark({
        bookmarkId: favoriteId,
        referenceId: Number(g.id),
        memberId: this.memberId,
        recordType: 'Funding opportunity',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          if (res?.successCode === 1) {
            this.favoriteIds.delete(g.id);
            this.favKnown.set(g.id, false);
            this.api.clearCache(); // details page par purana isFavorite na dikhe
            this.showToast(res.message || 'Removed successfully');
          } else {
            g.isFav = true; // server ne mana kiya to wapas saved
            this.showToast(res?.message || 'Could not remove this grant. Please try again.', true);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Bookmark remove error:', err);
          this.saving.delete(g.id);
          g.isFav = true; // error aaya to wapas saved
          this.showToast('Could not remove this grant. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  // favoriteId detail API se lao, mile to remove chalao (sirf ek baar try, loop nahi)
  private resolveFavoriteIdThenRemove(g: GrantCardData): void {
    const slug = friendlyUrl(g.url);
    if (!slug || this.refreshing.has(g.id)) {
      this.showToast('Could not remove this grant. Please refresh the page and try again.', true);
      return;
    }

    this.refreshing.add(g.id);
    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          this.refreshing.delete(g.id);
          const r = res?.result ?? res;
          const favId = Number(r?.favoriteId ?? r?.bookmarkId ?? 0);
          if (favId) {
            this.favoriteIds.set(g.id, favId);
            this.removeGrant(g);
          } else {
            console.error('favoriteId missing for grant', g.id);
            this.showToast(
              'Could not remove this grant. Please refresh the page and try again.',
              true,
            );
          }
        },
        error: () => {
          this.refreshing.delete(g.id);
          this.showToast('Could not remove this grant. Please try again.', true);
        },
      });
  }

  // Right side notification popup (<app-noti-popup /> app.html me ek baar lagana hai).
  // Same toast 1.5 sec ke andar dobara na dikhe.
  private lastToast = '';
  private lastToastAt = 0;
  private showToast(msg: string, err = false): void {
    const now = Date.now();
    if (msg === this.lastToast && now - this.lastToastAt < 1500) return;
    this.lastToast = msg;
    this.lastToastAt = now;

    if (err) {
      this.noti.error(msg);
    } else {
      this.noti.success(msg);
    }
  }

  /* =====================================================
     SORT + SELECTION
     ===================================================== */
  // Sort sirf current page ke grants par. Data aane par aur sort badalne par ek baar chalta hai.
  private sortCards(): void {
    this.pagedCards = [...this.cards].sort((a, b) => {
      switch (this.sortKey) {
        case 'late':
          return (b.deadline ?? '').localeCompare(a.deadline ?? '');
        case 'new':
          return (Date.parse(b.posted ?? '') || 0) - (Date.parse(a.posted ?? '') || 0);
        default:
          return (a.deadline ?? '').localeCompare(b.deadline ?? ''); // soonest first
      }
    });
  }

  // Jo grant select hai. Na mile to current page ki pehli grant
  get selected(): GrantCardData | null {
    const page = this.pagedCards;
    return page.find((c) => c.id === this.selectedId) ?? page[0] ?? null;
  }

  get activeFilterCount(): number {
    const f = this.applied;
    // Chip ki auto-filled dates ko filter count me nahi ginte
    const dates = this.activeWindow ? [] : [f.from, f.to];
    return [f.state.length, f.area.length, ...dates].filter(Boolean).length;
  }

  /* =====================================================
     DEADLINE ke helpers
     ===================================================== */
  daysLeft(g: GrantCardData): number {
    if (!g.deadline) return 0;
    return Math.max(0, daysBetween(g.deadline, this.today));
  }

  // Urgency: u1 = laal (7 din ya kam), u2 = orange (15 din ya kam), u3 = neela
  urgency(g: GrantCardData): Urgency {
    const d = this.daysLeft(g);
    return d <= 7 ? 'u1' : d <= 15 ? 'u2' : 'u3';
  }

  // Details me "Time left" box
  timeLeftShort(g: GrantCardData): string {
    const d = this.daysLeft(g);
    if (d === 0) return 'Today';
    return d === 1 ? '1 day' : `${d} days`;
  }

  // Details ke upar ka rangeen banner
  bannerText(g: GrantCardData): string {
    const d = this.daysLeft(g);
    const when = d === 0 ? 'Closes today' : d === 1 ? 'Closes in 1 day' : `Closes in ${d} days`;
    return `${when} · apply before ${this.formatDate(g.deadline)}`;
  }

  statusLabel(g: GrantCardData): string {
    return this.urgency(g) === 'u3' ? 'OPEN' : 'CLOSING SOON';
  }

  // Status ka rang: u1 = danger (laal), u2 = soon (orange), u3 = default (hara)
  statusClass(g: GrantCardData): string {
    const u = this.urgency(g);
    return u === 'u1' ? 'danger' : u === 'u2' ? 'soon' : '';
  }

  private formatDate(iso: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  /* =====================================================
     MOBILE helpers
     ===================================================== */
  // Mobile/tablet: is page ke .scss wala hi breakpoint (900px)
  private get isMobile(): boolean {
    return (
      this.isBrowser &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 900px)').matches
    );
  }

  toggleFilters(): void {
    this.filtersOpen = !this.filtersOpen;
  }

  closeDetail(): void {
    this.detailOpen = false;
    setTimeout(() => window.scrollTo({ top: this.listScroll }), 0);
  }

  /* =====================================================
     EVENTS
     ===================================================== */
  onSearch(): void {
    this.applied = { ...this.draft };
    // Dates chip wali hi hain to chip on rehne do, user ne alag dates dali to chip hata do
    if (this.activeWindow) {
      const sameAsChip =
        this.applied.from === this.dateOffset(0) &&
        this.applied.to === this.dateOffset(this.activeWindow);
      if (!sameAsChip) this.activeWindow = 0;
    }
    this.currentPage = 1;
    this.filtersOpen = false;
    this.loadGrants();
  }

  onReset(): void {
    this.draft = { state: [], area: [], from: '', to: '' };
    this.applied = { ...this.draft };
    this.activeWindow = 0;
    this.currentPage = 1;
    this.loadGrants();
  }

  onAdvanced(): void {
    console.log('Advanced Search'); // TODO: advanced search page ka route
  }

  // "Closing within" chip
  setWindow(days: number): void {
    this.activeWindow = days;
    this.today = todayStr();

    // Chip chuna to Deadline From = aaj, To = aaj + N din (pickers me dikhega).
    // "All upcoming" (0) par dono khali.
    const from = days ? this.dateOffset(0) : '';
    const to = days ? this.dateOffset(days) : '';
    this.draft = { ...this.draft, from, to };
    this.applied = { ...this.applied, from, to };

    this.currentPage = 1;
    this.loadGrants();
  }

  onSort(v: UpcomingSort): void {
    this.sortKey = v;
    this.sortCards();
  }

  // Card click
  onSelect(g: GrantCardData): void {
    // Mobile: preview/detail panel nahi, seedha full details page
    if (this.isMobile) {
      this.onView(g);
      return;
    }

    // Desktop: pehle jaisa right side preview panel
    this.selectedId = g.id;
    this.loadDetail(g);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadGrants();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadGrants();
  }

  isReminded(g: GrantCardData): boolean {
    return this.reminders.has(g.id);
  }

  toggleReminder(g: GrantCardData): void {
    if (this.reminders.has(g.id)) {
      this.reminders.delete(g.id);
    } else {
      this.reminders.add(g.id);
    }
  }

  // Full details page (same route jo "View Full Details" button use karta hai)
  onView(g: GrantCardData): void {
    this.router.navigate(['/grant', friendlyUrl(g.url) || g.id]);
  }

  onApply(): void {
    if (this.detail?.linkUrl) {
      window.open(this.detail.linkUrl, '_blank', 'noopener');
    }
  }

  // Mobile se desktop size par aane par selected grant ki detail load karo
  @HostListener('window:resize')
  onResize(): void {
    if (!this.isMobile && this.selected && !this.detail && !this.detailLoading) {
      this.loadDetail(this.selected);
    }
  }
}