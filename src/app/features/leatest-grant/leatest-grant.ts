import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  PLATFORM_ID,
  inject,
  isDevMode,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import {
  DropdownItem,
  GrantCardData,
  GrantDetailView,
  SortKey,
  SortOption,
} from '../../../datatype';
import { LATEST_SORT_OPTIONS, MENU_ROUTES } from '../../core/mock-data';
import {
  ActivityService,
  dropdownItems,
  isoDate,
  oneOf,
  shortList,
  whole,
} from '../../core/activity.service';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { isAlreadySaved, parseSavedGrants, slugKey } from '../../core/bookmarks';
import { daysBetween, friendlyUrl, mapDetail, todayStr } from '../../core/grant-utils';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';
import { DatePicker } from '../../shared/date-picker/date-picker';

interface LatestFilter {
  state: DropdownItem[];
  area: DropdownItem[];
  from: string;
  to: string;
}

// Mobile/tablet breakpoint (SCSS ke @media (max-width: 900px) ke saath same rakhna)
const MOBILE_BREAKPOINT = 900;

// Empty deadline wale grants sort me sabse last aayen
const FAR_DATE = '9999-12-31';

// Naye API ko ye platform / viewType chahiye
const API_PLATFORM = 'US-DASHBOARD';
const API_VIEW_TYPE = 'Local';

// Post date ke itne din ke andar ho to "NEW" badge
const NEW_DAYS = 7;

const FALLBACK_IMG = 'png/grant-default.png';

// Bookmark API ka recordType (grants ke liye)
const BOOKMARK_TYPE = 'Funding opportunity';

@Component({
  selector: 'app-leatest-grant',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, FilterDropdown, DatePicker, CompareButton],
  templateUrl: './leatest-grant.html',
  styleUrl: './leatest-grant.scss',
})
export class LeatestGrant implements OnInit {
  constructor(
    private router: Router,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
    private host: ElementRef<HTMLElement>,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);
  private activity = inject(ActivityService);
  private route = inject(ActivatedRoute);
  private resumeId: unknown = null; // pichli baar chuni hui grant

  // TODO: user ka IP kahin se lena (backend ya header se), production se pehle hardcode hatao
  private readonly userIp = '115.247.76.82';

  // Numeric id -> list + detail + bookmark API. Auth se nahi mili to cookie key decrypt karke aati hai.
  private memberId = 0;

  // Cookie se: encrypted key (sirf memberId resolve karne ke fallback me kaam aata hai)
  private get memberKey(): string {
    return this.auth.getMemberKey();
  }

  sortOptions: SortOption[] = LATEST_SORT_OPTIONS;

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
  loading = false;
  error = '';

  // Purani list request cancel karne ke liye
  private listSub?: Subscription;

  /* =====================================================
     FILTERS
     ===================================================== */
  draft: LatestFilter = { state: [], area: [], from: '', to: '' };
  applied: LatestFilter = { state: [], area: [], from: '', to: '' };
  sortKey: SortKey = 'newest';
  currentPage = 1;
  pageSize = 10;
  filtersOpen = false;

  /* =====================================================
     SELECTION + DETAIL
     ===================================================== */
  selectedId: number | string | null = null;
  detail: GrantDetailView | null = null;
  detailLoading = false;
  detailError = false;
  detailErrMsg = ''; // sirf dev build me bharta hai (isDevMode), production me khali
  private detailCache = new Map<number | string, GrantDetailView>();

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) STATE
     ===================================================== */
  // Jin grants ki save/remove request abhi chal rahi hai (double click na ho)
  private saving = new Set<number | string>();

  // grant id -> server ka bookmark id. Remove isi se hota hai.
  // GetBookmarks ya AddBookmark ke response se bharta hai.
  private favoriteIds = new Map<number | string, number>();

  // Saved grants ka status (id -> true/false). Save/remove ke baad yahan update hota hai.
  private favKnown = new Map<number | string, boolean>();

  // url slug -> bookmark id (jab saved list ka grant id match na kare)
  private favSlugs = new Map<string, number>();

  // GetBookmarks ka jawab aa gaya (ya fail hua) = saved status pata hai
  private bookmarksReady = false;

  /* =====================================================
     CONTINUE WHERE YOU LEFT OFF
     ===================================================== */
  // Dashboard ke "Continue Browsing" se aaye ho to pichli state wapas lagao
  private restore(): void {
    const s = this.activity.resume('latest', this.route) as any;
    if (!s) return;
    const f = s.filter ?? {};
    this.applied = {
      state: dropdownItems(f.state),
      area: dropdownItems(f.area),
      from: isoDate(f.from),
      to: isoDate(f.to),
    };
    this.draft = { ...this.applied };
    this.sortKey = oneOf(s.sortKey, ['newest', 'deadline', 'title'], 'newest');
    this.currentPage = whole(s.page, 1);
    this.pageSize = whole(s.pageSize, 10, 100);
    this.resumeId = s.selectedId;
  }

  private remember(): void {
    const f = this.applied;
    const detail = [
      shortList(f.state.map((x) => x.name)),
      shortList(f.area.map((x) => x.name)),
      f.from || f.to ? `${f.from || '…'} – ${f.to || '…'}` : '',
    ].filter(Boolean);

    this.activity.remember('latest', {
      url: MENU_ROUTES['latest'],
      detail: detail.join(' · ') || 'All latest grants',
      note: `Page ${this.currentPage}`,
      state: {
        filter: f,
        sortKey: this.sortKey,
        page: this.currentPage,
        pageSize: this.pageSize,
        selectedId: this.selectedId,
      },
    });
  }

  ngOnInit(): void {
    if (this.isBrowser) {
      this.restore();

      // img ka error event bubble nahi hota, isliye capture=true
      const el = this.host.nativeElement;
      el.addEventListener('error', this.onImgError, true);
      this.destroyRef.onDestroy(() => el.removeEventListener('error', this.onImgError, true));

      // memberId resolve -> GetBookmarks (kaun si grants saved hain) -> phir list load
      this.resolveMemberId()
        .pipe(
          switchMap(() => this.loadBookmarks()),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe(() => this.loadGrants());
    }
  }
  private onImgError = (ev: Event): void => {
    const img = ev.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.getAttribute('src') === FALLBACK_IMG) return; // loop na bane
    img.src = FALLBACK_IMG;
  };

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

    const key = this.memberKey;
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
     GET BOOKMARKS (pehle se saved hai ya nahi)
     GET /Bookmark/GetBookmarks?MemberId=36
     ===================================================== */
  private loadBookmarks(): Observable<void> {
    if (!this.memberId) {
      this.bookmarksReady = true;
      return of(undefined);
    }

    return this.api.getBookmarks(this.memberId).pipe(
      tap((res) => this.applyBookmarks(res)),
      map(() => undefined),
      catchError((err) => {
        console.error('GetBookmarks error:', err);
        // bookmarksReady false hi rehne do: saved status detail API ke isFavorite se aayega
        return of(undefined);
      }),
    );
  }

  // GetBookmarks response -> saved ids + bookmark ids.
  // Response ke key naam core/bookmarks.ts me hain.
  private applyBookmarks(res: any): void {
    // 200 aaya par API fail hai / list nahi hai: isse "kuch saved nahi" mat samjho
    const saved = parseSavedGrants(res);
    if (!saved) throw new Error(res?.message || 'GetBookmarks: list nahi mili');

    this.favoriteIds.clear();
    this.favKnown.clear();
    this.favSlugs = saved.slugs;

    for (const [id, bookmarkId] of saved.ids) {
      this.favKnown.set(id, true);
      if (bookmarkId) this.favoriteIds.set(id, bookmarkId);
    }
    this.cards.forEach((c) => this.linkBySlug(c));

    this.bookmarksReady = true;
  }

  // Saved list me grant id na mile to url se pehchano
  private linkBySlug(g: GrantCardData): void {
    const bookmarkId = this.favSlugs.get(slugKey(g.url));
    if (bookmarkId === undefined || this.favKnown.has(g.id)) return;
    this.favKnown.set(g.id, true);
    if (bookmarkId) this.favoriteIds.set(g.id, bookmarkId);
  }

  // Id na mile (AddBookmark ke baad) to list dobara lo, taaki remove chal sake
  private refreshBookmarks(g: GrantCardData): void {
    this.loadBookmarks()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.favKnown.set(g.id, g.isFav === true); // abhi save kiya hai, list me na bhi mile
        this.cdr.markForCheck();
      });
  }

  /* =====================================================
     NAYE API KA RESPONSE -> CARD
     Response item: grantIndex, grantTitle, postDate, deadLineDate, grantType,
     grantSize, donorAgency, grantLogoImage, shortIntro, friendlyUrltext
     ===================================================== */
  private p2(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  // "May 30, 2027" -> "2027-05-30". Galat ho to ''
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
      state: 'United States',
      description: String(r.shortIntro ?? '').trim(),
      image: String(r.grantLogoImage ?? '').trim() || FALLBACK_IMG,
      isNew: this.isRecent(posted),
      isFav: false,
    } as unknown as GrantCardData;
  }

  /* =====================================================
     LIST API
     Request : { pageIndex, pageSize, memberId:"36", Platform, UserIP, ViewType, states, issues, fromDate, toDate }
     Response: { successCode: 1, item1: [...grants], item2: total }
     ===================================================== */
  loadGrants(): void {
    this.listSub?.unsubscribe();
    const f = this.applied;
    this.today = todayStr();
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    // memberId pehle se resolve ho chuka hota hai, par safe rehne ke liye dobara check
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
            // Poora { id, name } object (pehle jaisa). API sirf id maange to yahan id array kar dena.
            states: f.state.map((s) => ({ id: s.id, name: s.name })),
            issues: f.area.map((a) => ({ id: a.id, name: a.name })),
            fromDate: f.from || null,
            toDate: f.to || null,
          };
          return this.api.getLatestGrants(payload);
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
            this.error = res?.message || 'Could not load grants. Please try again.';
            this.loading = false;
            this.cdr.markForCheck();
            return;
          }

          const list: any[] = res?.item1 ?? [];

          // Saved state: GetBookmarks / save-remove se jo pata hai wahi
          this.cards = list.map((r) => {
            const card = this.mapCard(r);
            this.linkBySlug(card);
            card.isFav = this.favKnown.get(card.id) ?? this.favoriteIds.has(card.id);
            return card;
          });
          this.sortCards();

          // item2 = total records
          this.totalItems = Number(res?.item2) || 0;

          this.loading = false;

          // Naye page par pehli grant select
          // (resume par pichli chuni hui grant, agar ab bhi isi page par hai)
          const back = this.pagedCards.find((c) => c.id === this.resumeId);
          this.resumeId = null;
          this.selectedId = (back ?? this.pagedCards[0])?.id ?? null;
          this.detail = null;
          this.detailError = false;
          this.detailErrMsg = '';

          // Mobile par detail panel dikhta hi nahi (tap par seedha details page khulta hai),
          // to bekaar API call mat karo.
          if (!this.isMobile) {
            this.loadDetail(this.selected);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('List API error:', err);
          this.cards = [];
          this.pagedCards = [];
          this.totalItems = 0;
          this.selectedId = null;
          this.detail = null;
          this.error = 'Could not load grants. Please try again.';
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  /* =====================================================
     DETAIL API
     ===================================================== */
  loadDetail(g: GrantCardData | null): void {
    if (!g || !this.isBrowser) return;

    const cached = this.detailCache.get(g.id);
    if (cached) {
      this.detail = cached;
      this.detailLoading = false;
      this.detailError = false;
      this.detailErrMsg = '';
      this.cdr.markForCheck();
      return;
    }

    const slug = friendlyUrl(g.url);
    if (!slug) {
      console.warn('Detail: friendlyURL empty, g.url =', g.url);
      this.detail = null;
      this.detailLoading = false;
      this.detailError = true;
      this.detailErrMsg = this.dbg('friendlyURL empty');
      this.cdr.markForCheck();
      return;
    }

    this.detail = null;
    this.detailLoading = true;
    this.detailError = false;
    this.detailErrMsg = '';
    this.cdr.markForCheck();

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          // Saved state hamesha apply karo (user ne grant badal li ho tab bhi sahi rahe)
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
              this.detailCache.set(g.id, view);
              this.detail = view;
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

  // Debug text sirf dev build me user ko dikhta hai
  private dbg(msg: string): string {
    return isDevMode() ? msg : '';
  }

  /* =====================================================
     SAVED STATE SYNC
     ===================================================== */
  // Save button tab tak kaam nahi karta jab tak saved status pata na ho.
  // GetBookmarks aa gaya ho to har grant ka status pata hai (list me nahi = saved nahi).
  // Logged-out user (memberId nahi) ko block nahi karte.
  isFavKnown(g: GrantCardData): boolean {
    return !this.memberId || this.bookmarksReady || this.favKnown.has(g.id);
  }

  // Detail API response se saved state lena (sirf tab, jab GetBookmarks load na hua ho)
  private applyFavFromDetail(g: GrantCardData, raw: any): void {
    // Save/remove chal raha hai: optimistic UI ko mat chhedo
    if (this.saving.has(g.id)) return;

    // GetBookmarks se state pata hai: wahi final hai, detail ka isFavorite ignore
    if (this.bookmarksReady) {
      g.isFav = this.favKnown.get(g.id) ?? this.favoriteIds.has(g.id);
      return;
    }

    // Fallback: GetBookmarks fail hua to detail ke isFavorite se
    const known = this.favKnown.get(g.id);
    if (known !== undefined) {
      g.isFav = known;
      return;
    }

    const r = raw?.result ?? raw;
    if (!r || typeof r.isFavorite !== 'boolean') return;

    g.isFav = r.isFavorite;
    this.favKnown.set(g.id, r.isFavorite);

    const favId = Number(r.favoriteId ?? r.bookmarkId ?? 0);
    if (r.isFavorite && favId) this.favoriteIds.set(g.id, favId);
    if (!r.isFavorite) this.favoriteIds.delete(g.id);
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

    // Saved status abhi pata nahi: already-saved grant dobara save na ho jaye
    if (!this.isFavKnown(g)) {
      this.noti.info('Please wait, checking saved status...');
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
                bookmarkId: 0,
                memberId: String(memberId),
                referenceId: Number(g.id),
                recordType: BOOKMARK_TYPE,
              } as any)
            : of(null),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res: any) => {
          this.saving.delete(g.id);

          // null = memberId mila hi nahi (user logged in nahi hai)
          if (res === null) {
            g.isFav = false;
            this.showToast('Please log in to save grants.', true);
          } else if (res.successCode === 1) {
            // Success sirf successCode se maano. Bookmark id optional hai.
            const favId = Number(res.result?.favoriteId ?? res.result?.bookmarkId ?? 0);
            if (favId) this.favoriteIds.set(g.id, favId);
            else this.refreshBookmarks(g); // id nahi mili: list dobara lo, taaki remove chal sake
            this.favKnown.set(g.id, true);
            this.api.clearCache(); // details page par purana saved status na dikhe
            this.showToast(res.message || 'Saved successfully');
          } else if (isAlreadySaved(res)) {
            // Server ke paas pehle se saved hai: error nahi, button saved hi rehne do
            this.favKnown.set(g.id, true);
            this.refreshBookmarks(g);
            this.noti.info('Already saved');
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
    if (!favoriteId) {
      // Bookmark id pata nahi, isliye remove nahi kar sakte
      console.error('bookmarkId missing for grant', g.id);
      this.showToast('Could not remove this grant. Please refresh the page and try again.', true);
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
        recordType: BOOKMARK_TYPE,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          if (res?.successCode === 1) {
            this.favoriteIds.delete(g.id);
            this.favKnown.set(g.id, false);
            this.api.clearCache(); // details page par purana saved status na dikhe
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
  // Sort sirf current page ke grants par (API sort support kare to wahan bhejna better hai).
  // Data aane par aur sort badalne par ek baar chalta hai.
  private sortCards(): void {
    this.pagedCards = [...this.cards].sort((a, b) => {
      switch (this.sortKey) {
        case 'deadline':
          return (a.deadline || FAR_DATE).localeCompare(b.deadline || FAR_DATE);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return (b.posted ?? '').localeCompare(a.posted ?? '');
      }
    });
  }

  get selected(): GrantCardData | null {
    const page = this.pagedCards;
    return page.find((c) => c.id === this.selectedId) ?? page[0] ?? null;
  }

  get activeFilterCount(): number {
    const f = this.applied;
    return [f.state.length, f.area.length, f.from, f.to].filter(Boolean).length;
  }

  /* =====================================================
     DATE HELPERS
     ===================================================== */
  // Detail ke hisaab se deadline (ongoing ho to '')
  deadlineOf(g: GrantCardData): string {
    return this.detail ? this.detail.deadline : g.deadline;
  }

  isOngoing(): boolean {
    return !!this.detail?.ongoing;
  }

  // Deadline me kitne din bache (negative = nikal chuki). Deadline nahi hai to null.
  private daysLeft(g: GrantCardData): number | null {
    const d = this.deadlineOf(g);
    if (!d) return null;
    return daysBetween(d, this.today);
  }

  isClosingSoon(g: GrantCardData): boolean {
    if (this.isOngoing()) return false;
    const left = this.daysLeft(g);
    return left !== null && left >= 0 && left <= 10;
  }

  isClosed(g: GrantCardData): boolean {
    if (this.isOngoing()) return false;
    const left = this.daysLeft(g);
    return left !== null && left < 0;
  }

  /* =====================================================
     MOBILE helper
     ===================================================== */
  // Mobile/tablet: SCSS ke breakpoint (900px) jaisa hi
  private get isMobile(): boolean {
    return (
      this.isBrowser &&
      typeof window !== 'undefined' &&
      window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches
    );
  }

  toggleFilters(): void {
    this.filtersOpen = !this.filtersOpen;
  }

  /* =====================================================
     EVENTS
     ===================================================== */
  onSearch(): void {
    this.applied = { ...this.draft };
    this.currentPage = 1;
    this.filtersOpen = false;
    this.selectedId = null;
    this.loadGrants();
    this.remember();
  }

  onReset(): void {
    this.draft = { state: [], area: [], from: '', to: '' };
    this.applied = { ...this.draft };
    this.currentPage = 1;
    this.loadGrants();
    this.activity.forget('latest');
  }

  onAdvanced(): void {
    console.log('Advanced Search'); // TODO: advanced search page ka route
  }

  onSort(v: SortKey): void {
    this.sortKey = v;
    this.sortCards();
    this.remember();
  }

  // Card click
  onSelect(g: GrantCardData): void {
    // Mobile: preview panel nahi, seedha full details page
    if (this.isMobile) {
      this.onView(g);
      return;
    }

    // Desktop: right side preview panel
    this.selectedId = g.id;
    this.loadDetail(g);
    this.remember();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.selectedId = null;
    this.loadGrants();
    this.remember();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.selectedId = null;
    this.loadGrants();
    this.remember();
  }

  // Full details page (same route jo "View Full Details" button use karta hai)
  onView(g: GrantCardData): void {
    this.selectedId = g.id;
    this.remember();
    this.router.navigate(['/grant', friendlyUrl(g.url) || g.id]);
  }

  onApply(): void {
    if (this.detail?.linkUrl) {
      window.open(this.detail.linkUrl, '_blank', 'noopener');
    }
  }

  // Mobile se desktop resize par detail load karo (error me baar-baar retry nahi)
  @HostListener('window:resize')
  onResize(): void {
    if (
      !this.isMobile &&
      this.selected &&
      !this.detail &&
      !this.detailLoading &&
      !this.detailError
    ) {
      this.loadDetail(this.selected);
    }
  }
}
