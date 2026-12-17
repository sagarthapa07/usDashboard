import { DatePipe, NgClass } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ViewChild,
  afterNextRender,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { Observable, Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import {
  AdvanceSearchRequest,
  AdvancedFilterValue,
  DropdownItem,
  GrantCardData,
  SearchBarType,
  SearchBarValue,
  SortKey,
} from '../../../datatype';
import {
  ADV_CLOSING_SOON_DAYS,
  ADV_GRANT_TYPES,
  ADV_PAGE,
  ADV_PAGE_SIZE,
  ADV_SORT_OPTIONS,
  ADV_TYPE_CHIPS,
  MENU_ROUTES,
} from '../../core/mock-data';
import {
  ActivityService,
  dropdownItems,
  ids,
  isoDate,
  oneOf,
  text,
  texts,
  whole,
} from '../../core/activity.service';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { friendlyUrl } from '../../core/grant-utils';
import { NotiPopupService } from '../../core/notipopup';
import { AdvancedFilter } from '../../shared/advanced-filter/advanced-filter';
import { Pagination } from '../../shared/pagination/pagination';

/* Card ke icon tile + badge ka rang type se aata hai (design jaisa) */
const TYPE_VISUAL: Record<string, { icon: string; cls: string }> = {
  Grant: { icon: 'bi-currency-dollar', cls: 't-grant' },
  Program: { icon: 'bi-clipboard', cls: 't-program' },
  Fellowship: { icon: 'bi-mortarboard', cls: 't-fellowship' },
  Scholarship: { icon: 'bi-book', cls: 't-scholarship' },
};

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

interface SavedSearch {
  id: string;
  label: string;
  search: SearchBarValue;
  filters: AdvancedFilterValue;
  postedRecent?: boolean; // "Posted in last N days" option lagi thi
}

const SAVED_KEY = 'advSavedSearches';

const USER_IP = '115.247.76.82'; // TODO: real IP

const FALLBACK_IMG = '/png/grant-default.png';

// "Posted in last N days" button ke din
const POSTED_RECENT_DAYS = 30;

// AdvanceGrantsSearch response (item1/item2 top level par aate hain)
interface AdvanceApiItem {
  grantIndex: number;
  grantTitle: string;
  postDate: string;
  deadLineDate: string;
  grantType: string;
  grantSize: string;
  donorAgency: string;
  grantLogoImage?: string;
  shortIntro?: string;
  friendlyUrltext: string;
}

interface AdvanceApiResponse {
  status: number;
  message: string;
  successCode: number;
  item1?: AdvanceApiItem[];
  item2?: number;
}

@Component({
  selector: 'app-advance-search',
  imports: [FormsModule, NgClass, DatePipe, AdvancedFilter, Pagination, CompareButton],
  templateUrl: './advance-search.html',
  styleUrl: './advance-search.scss',
})
export class AdvanceSearch {
  @ViewChild(AdvancedFilter) filterCmp?: AdvancedFilter;

  private api = inject(Api);
  private auth = inject(Auth);
  private noti = inject(NotiPopupService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private activity = inject(ActivityService);
  private route = inject(ActivatedRoute);

  typeChips = ADV_TYPE_CHIPS;
  heading = ADV_PAGE;
  sortOptions = ADV_SORT_OPTIONS;
  closingDays = ADV_CLOSING_SOON_DAYS;
  postedDays = POSTED_RECENT_DAYS;

  // Dropdown data: API se aayega
  states: DropdownItem[] = [];
  areas: DropdownItem[] = [];
  donors: DropdownItem[] = [];

  // search = abhi screen par jo hai (draft), applied = jo API ko gaya
  search: SearchBarValue = {
    keyword: '',
    type: 'all',
    closingSoon: false,
    includeExpired: false,
    ongoingGrants: false,
  };
  applied: SearchBarValue = { ...this.search };
  filters: AdvancedFilterValue = {
    dateBy: 'post',
    from: '',
    to: '',
    states: [],
    areas: [],
    grantSizes: [],
    grantTypes: [],
    donors: [],
  };

  // "Posted in last N days" option on hai ya nahi (closing option ke saath ek hi time par ek chalta hai)
  postedRecent = false;
  private appliedPosted = false; // jo search me sach me laga hai

  // Grant type ka draft selection: upar ke chips aur filter dono isi se sync hain.
  // Khaali [] = "All Types" (koi type filter nahi)
  draftTypes: string[] = [];

  sortKey: SortKey = 'newest';
  pageSize = ADV_PAGE_SIZE;
  page = 1;
  results: GrantCardData[] = []; // sirf current page ka data (server se)
  total = 0; // server ka total count (item2)
  loading = false;
  saved = new Set<string>(); // bookmarked grants (template isi se heart/bookmark dikhata hai)
  filtersOpenMobile = false;
  savedMsg = '';
  savedSearches: SavedSearch[] = this.loadSaved();

  private searchSub?: Subscription;

  /* =====================================================
     BOOKMARK (grant save) STATE
     ===================================================== */
  // Numeric member id (bookmark API ke liye). Auth se, nahi mila to cookie key decrypt karke.
  private memberId = 0;

  // Jin grants ki save/remove/check request abhi chal rahi hai (double click na ho)
  private saving = new Set<string>();

  // grant id -> favoriteId. Remove isi se hota hai.
  private favoriteIds = new Map<string, number>();

  // Server se pata chali favorite state (id -> true/false)
  private favKnown = new Map<string, boolean>();

  constructor() {
    this.restore();
    this.loadDropdowns();
    this.fetch();
  }

  /* ---------- CONTINUE WHERE YOU LEFT OFF ---------- */
  // Dashboard ke "Resume Search" se aaye ho to pichli search wapas lagao
  private restore(): void {
    const s = this.activity.resume('search', this.route) as any;
    if (!s) return;

    const f = s.filters ?? {};
    this.search = {
      keyword: text(s.search?.keyword),
      type: 'all',
      closingSoon: s.search?.closingSoon === true,
      includeExpired: s.search?.includeExpired === true,
      ongoingGrants: s.search?.ongoingGrants === true,
    };
    this.postedRecent = s.postedRecent === true;
    this.filters = this.freshDates(
      {
        dateBy: oneOf(f.dateBy, ['post', 'deadline'], 'post'),
        from: isoDate(f.from),
        to: isoDate(f.to),
        states: ids(f.states),
        areas: ids(f.areas),
        grantSizes: texts(f.grantSizes),
        grantTypes: texts(f.grantTypes),
        donors: ids(f.donors),
      },
      this.search.closingSoon,
      this.postedRecent,
    );
    // Filter me id hoti hai, API ko naam chahiye. Dropdown APIs aane se pehle hi search chalti hai,
    // isliye chune hue naam saved state se
    this.states = dropdownItems(s.states);
    this.areas = dropdownItems(s.areas);
    this.donors = dropdownItems(s.donors);
    this.applied = { ...this.search };
    this.appliedPosted = this.postedRecent;
    this.onTypesChange(this.filters.grantTypes);
    this.sortKey = oneOf(s.sortKey, ['newest', 'deadline', 'title'], 'newest');
    this.pageSize = whole(s.pageSize, ADV_PAGE_SIZE, 100);
    this.page = whole(s.page, 1);

    // Left filter render hone ke baad usme bhi wahi selection dikhao
    afterNextRender(() => {
      this.filterCmp?.setFilter(this.filters);
      this.cdr.markForCheck();
    });
  }

  // User ne search / page / sort badla: dashboard par Resume ke liye yaad rakho
  private remember(): void {
    const f = this.filters;
    const chosen = (vals: (string | number)[], list: DropdownItem[]) =>
      list.filter((x) => vals.includes(x.id));
    const detail = this.describe(this.applied, {
      ...f,
      states: this.toNames(f.states, this.states),
      areas: this.toNames(f.areas, this.areas),
      donors: this.toNames(f.donors, this.donors),
    });

    if (!detail && this.page === 1 && this.sortKey === 'newest') {
      this.activity.forget('search');
      return;
    }
    this.activity.remember('search', {
      url: MENU_ROUTES['adv'],
      detail: detail || 'All grants',
      note: `Page ${this.page}`,
      state: {
        search: this.applied,
        filters: f,
        states: chosen(f.states, this.states),
        areas: chosen(f.areas, this.areas),
        donors: chosen(f.donors, this.donors),
        postedRecent: this.appliedPosted,
        sortKey: this.sortKey,
        page: this.page,
        pageSize: this.pageSize,
      },
    });
  }

  // "Closing / Posted in N days" ki dates hamesha aaj ke hisaab se
  private freshDates(
    f: AdvancedFilterValue,
    closingSoon: boolean,
    postedRecent: boolean,
  ): AdvancedFilterValue {
    if (closingSoon) {
      return { ...f, dateBy: 'deadline', from: this.today(), to: this.plusDays(this.closingDays) };
    }
    if (postedRecent) {
      return { ...f, dateBy: 'post', from: this.minusDays(this.postedDays), to: this.today() };
    }
    return f;
  }

  /* ---------- dropdown APIs ---------- */
  private loadDropdowns(): void {
    this.api.getStates().subscribe({
      next: (res) => {
        this.states = (res?.countries ?? []).map((c) => ({ id: c.countryid, name: c.countryname }));
        this.cdr.markForCheck();
      },
    });

    this.api.getIssues().subscribe({
      next: (res) => {
        this.areas = (res?.issues ?? []).map((i) => ({ id: i.id, name: i.issue }));
        this.cdr.markForCheck();
      },
    });

    // Response: { status, message, donorAgencies: [{ text, value }] }
    this.api.getDonorAgencies().subscribe({
      next: (res) => {
        const arr: any[] = Array.isArray(res) ? res : (res?.donorAgencies ?? []);
        const seen = new Set<string>();
        const list: DropdownItem[] = [];

        for (const d of arr) {
          const name = String(typeof d === 'string' ? d : (d?.text ?? d?.value ?? '')).trim();
          if (!name || seen.has(name)) continue;
          seen.add(name);
          list.push({ id: name, name }); // API ko name hi jata hai, isliye id bhi name
        }

        this.donors = list;
        this.cdr.markForCheck();
      },
      error: () => {
        this.donors = [];
        this.cdr.markForCheck();
      },
    });
  }

  /* ---------- helpers ---------- */
  private fmt(d: Date): string {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  // Local date (toISOString India me raat ko din galat kar deta hai)
  private today(): string {
    return this.fmt(new Date());
  }

  private plusDays(n: number): string {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return this.fmt(d);
  }

  // aaj se N din pehle ki date
  private minusDays(n: number): string {
    return this.plusDays(-n);
  }

  // "February 26, 2027" -> "2027-02-26" ("Ongoing" / khaali -> "")
  private toIso(text: string): string {
    const m = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec((text ?? '').trim());
    if (!m) return '';
    const mon = MONTHS.indexOf(m[1].toLowerCase());
    if (mon < 0) return '';
    return `${m[3]}-${String(mon + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  }

  // Filter se id ya name kuch bhi aaye, API ko hamesha name bhejna hai
  private toNames(vals: (string | number)[], list: DropdownItem[]): string[] {
    return (vals ?? []).map((v) => {
      const hit = list.find((x) => String(x.id) === String(v) || x.name === v);
      return hit ? hit.name : String(v);
    });
  }

  daysLeft(deadline: string): number | null {
    if (!deadline) return null;
    const ms =
      new Date(deadline + 'T00:00:00Z').getTime() - new Date(this.today() + 'T00:00:00Z').getTime();
    return Math.round(ms / 86_400_000);
  }

  isExpired(g: GrantCardData): boolean {
    const d = this.daysLeft(g.deadline);
    return d !== null && d < 0;
  }

  visual(g: GrantCardData) {
    return TYPE_VISUAL[g.type ?? 'Grant'] ?? TYPE_VISUAL['Grant'];
  }

  // Image khali / "null" / "undefined" ho to default image
  imageSrc(g: GrantCardData): string {
    const raw = String(g?.image ?? '').trim();
    const bad = !raw || ['null', 'undefined'].includes(raw.toLowerCase());
    return bad ? FALLBACK_IMG : raw;
  }

  // Image load na ho (403 / 404) to default lagao. Default bhi fail ho to loop nahi banta.
  onImgError(ev: Event): void {
    const el = ev.target as HTMLImageElement;
    if (el.dataset['fallback'] === '1') return;
    el.dataset['fallback'] = '1';
    el.src = FALLBACK_IMG;
  }

  /* ---------- Grant type chips (multi-select) <-> filter sync ----------
     Rules:
     - All Types dabao  => baaki sab unselect (draftTypes = [])
     - Koi bhi type dabao => All Types hat jata hai, jitne chaho select kar sakte ho
     - Saare types ek-ek karke select ho gaye => wapas All Types
     - Last type unselect kiya => All Types
  */
  isChipActive(key: string): boolean {
    if (key === 'all') return this.draftTypes.length === 0;
    return this.draftTypes.includes(key);
  }

  setType(t: string): void {
    let keys: string[];

    if (t === 'all') {
      keys = [];
    } else {
      keys = this.draftTypes.includes(t)
        ? this.draftTypes.filter((x) => x !== t)
        : [...this.draftTypes, t];

      if (keys.length === ADV_GRANT_TYPES.length) keys = []; // sab select = All Types
    }

    this.filterCmp?.setGrantTypes(keys);
    this.draftTypes = keys;
  }

  // Filter ke andar type badle => chips update (API call nahi)
  onTypesChange(types: string[]): void {
    this.draftTypes = types.length === ADV_GRANT_TYPES.length ? [] : types;
  }

  /* ---------- events ---------- */
  // Closing in N days: Deadline date select + From = aaj, To = aaj + N din
  toggleClosing(): void {
    this.search.closingSoon = !this.search.closingSoon;

    if (this.search.closingSoon) {
      this.search.ongoingGrants = false;
      this.postedRecent = false; // dono date options ek saath nahi chalte
      this.filterCmp?.setDateRange('deadline', this.today(), this.plusDays(this.closingDays));
    } else {
      this.filterCmp?.clearDates();
    }
  }

  // Posted in last N days: Post Date select + From = aaj - N din, To = aaj
  togglePosted(): void {
    const on = !this.postedRecent;

    if (on) {
      this.search.closingSoon = false; // dono date options ek saath nahi chalte
      this.filterCmp?.setDateRange('post', this.minusDays(this.postedDays), this.today());
    } else {
      this.filterCmp?.clearDates();
    }

    // Flag baad me set hota hai, taaki filter ka dateChange event isse na gira de
    this.postedRecent = on;
  }

  toggleOngoing(): void {
    this.search.ongoingGrants = !this.search.ongoingGrants;

    if (this.search.ongoingGrants && this.search.closingSoon) {
      this.search.closingSoon = false;
      this.filterCmp?.clearDates(); // closing ki auto dates hata do
    }
  }

  toggleExpired(): void {
    this.search.includeExpired = !this.search.includeExpired;
  }

  // User ne filter me date khud badli / clear all kiya => Closing / Posted option band
  onDateChange(): void {
    this.search.closingSoon = false;
    this.postedRecent = false;
  }

  // Draft ko applied bana do (API call yahan nahi hoti)
  private commit(): void {
    this.applied = { ...this.search };
    if (this.filterCmp) this.filters = this.filterCmp.snapshot();
    this.appliedPosted = this.postedRecent;
    this.page = 1;
  }

  // Search button (upar wala aur filter ke neeche wala dono yahi chalate hain)
  runSearch(): void {
    this.commit();
    this.filtersOpenMobile = false;
    this.fetch();
    this.remember();
  }

  // API me sort nahi hai, isliye sirf current page ke results sort hote hain
  onSortChange(): void {
    this.results = this.sorted(this.results);
    this.remember();
  }

  resetAll(): void {
    this.search = {
      keyword: '',
      type: 'all',
      closingSoon: false,
      includeExpired: false,
      ongoingGrants: false,
    };
    this.postedRecent = false;
    this.sortKey = 'newest';
    this.filterCmp?.clearAll();
    this.draftTypes = [];
    this.commit();
    this.fetch();
    this.remember();
  }

  /* ---------- API call ---------- */
  private buildPayload(memberId: number): AdvanceSearchRequest {
    const s = this.applied;
    const f = this.filters;

    let filterBy = '-';
    let fromDate: string | null = null;
    let toDate: string | null = null;

    if (f.from || f.to) {
      filterBy = f.dateBy === 'deadline' ? 'DD' : 'PD';
      fromDate = f.from || null;
      toDate = f.to || null;
    } else if (s.closingSoon) {
      filterBy = 'DD';
      fromDate = this.today();
      toDate = this.plusDays(this.closingDays);
    }

    // Saare types select hain to matlab koi filter nahi => khaali bhejo
    const types = f.grantTypes ?? [];
    const grantTypes = types.length === ADV_GRANT_TYPES.length ? [] : types;

    // Sample jaisa payload: sirf ek set keys (Platform / UserIP / ViewType)
    return {
      pageIndex: this.page,
      pageSize: this.pageSize,
      memberId: String(memberId),
      Platform: 'US-DASHBOARD',
      UserIP: USER_IP,
      ViewType: 'Local',
      filterBy,
      fromDate,
      toDate,
      SearchText: s.keyword.trim(),
      deadlineFreeGrants: s.ongoingGrants ?? false,
      includeExpired: s.includeExpired,
      issues: this.toNames(f.areas, this.areas),
      states: this.toNames(f.states, this.states),
      grantSizes: f.grantSizes ?? [],
      grantTypes,
      donors: this.toNames(f.donors, this.donors),
    } as unknown as AdvanceSearchRequest;
  }

  private fetch(): void {
    this.searchSub?.unsubscribe(); // purani request ka response naye ko overwrite na kare
    this.loading = true;

    // Pehle numeric memberId resolve, phir search
    this.searchSub = this.resolveMemberId()
      .pipe(switchMap((id) => this.api.advanceGrantsSearch(this.buildPayload(id))))
      .subscribe({
        next: (raw) => {
          const res = raw as unknown as AdvanceApiResponse;

          if (res?.successCode === 1) {
            this.results = this.sorted((res.item1 ?? []).map((x) => this.toCard(x)));
            this.total = res.item2 ?? 0;
          } else {
            // Backend ka error message user ko nahi dikhate, sirf console me
            console.error('Advance search failed:', res?.message);
            this.results = [];
            this.total = 0;
          }
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Advance search API error:', err);
          this.results = [];
          this.total = 0;
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }
  private toCard(x: AdvanceApiItem): GrantCardData {
    return {
      id: x.grantIndex,
      title: (x.grantTitle ?? '').trim(),
      donor: (x.donorAgency ?? '').trim(),
      amount: x.grantSize || 'Not Available',
      state: '',
      category: '',
      deadline: this.toIso(x.deadLineDate),
      posted: this.toIso(x.postDate),
      type: x.grantType as GrantCardData['type'],
      description: (x.shortIntro ?? '').trim(),
      icon: '',
      tone: '',
      image: x.grantLogoImage,
      url: (x.friendlyUrltext ?? '').trim(),
    };
  }

  private sorted(list: GrantCardData[]): GrantCardData[] {
    return [...list].sort((a, b) => {
      if (this.sortKey === 'title') return a.title.localeCompare(b.title);
      if (this.sortKey === 'deadline')
        return (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31');
      return (b.posted ?? '').localeCompare(a.posted ?? '');
    });
  }

  /* ---------- pagination (server side) ---------- */
  onPageChange(p: number): void {
    this.page = p;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.fetch();
    this.remember();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.fetch();
    this.remember();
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
     SAVE / REMOVE (BOOKMARK) API
     ===================================================== */
  // Card ka bookmark button
  toggleSave(g: GrantCardData, ev: Event): void {
    ev.stopPropagation();
    const k = String(g.id);
    if (this.saving.has(k)) return; // request chal rahi hai

    if (this.saved.has(k)) {
      this.removeGrant(g);
    } else if (this.favKnown.get(k) === false) {
      this.saveGrant(g); // pata hai ki saved nahi hai
    } else {
      this.checkThenSave(g); // state pata nahi: pehle detail API se check
    }
  }

  // List API se "isFavorite" nahi aata, isliye pehli baar detail API se state check karte hain.
  // Pehle se saved nikla to dobara save nahi karte (aur galti se remove bhi nahi).
  private checkThenSave(g: GrantCardData): void {
    const k = String(g.id);
    const slug = friendlyUrl(g.url);

    this.saving.add(k);

    this.resolveMemberId()
      .pipe(
        switchMap(
          (memberId) =>
            !memberId
              ? of(null)
              : slug
                ? this.api.getUsGrantDetail({ friendlyURL: slug, memberId, referenceId: 0 })
                : of({}), // slug nahi hai to check skip, seedha save
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res: any) => {
          this.saving.delete(k);

          // null = memberId mila hi nahi (user logged in nahi hai)
          if (res === null) {
            this.showToast('Please log in to save grants.', true);
            this.cdr.markForCheck();
            return;
          }

          const r = res?.result ?? res;
          if (r?.isFavorite === true) {
            // Pehle se saved hai: bas UI sahi karo
            const favId = Number(r.favoriteId ?? r.bookmarkId ?? 0);
            if (favId) this.favoriteIds.set(k, favId);
            this.favKnown.set(k, true);
            this.saved.add(k);
            this.showToast('Already in your saved grants', false, 'info');
            this.cdr.markForCheck();
            return;
          }

          this.favKnown.set(k, false);
          this.saveGrant(g);
        },
        error: (err) => {
          console.error('Favorite check error:', err);
          this.saving.delete(k);
          this.showToast('Could not check saved status. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  private saveGrant(g: GrantCardData): void {
    const k = String(g.id);
    if (this.saving.has(k)) return;

    this.saving.add(k);
    this.saved.add(k); // turant UI me saved dikhao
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
          this.saving.delete(k);

          // null = memberId mila hi nahi (user logged in nahi hai)
          if (res === null) {
            this.saved.delete(k);
            this.showToast('Please log in to save grants.', true);
          } else if (res.successCode === 1) {
            const favId = res.result?.favoriteId;
            if (favId) this.favoriteIds.set(k, favId);
            this.favKnown.set(k, true);
            this.api.clearCache(); // details page par purana isFavorite na dikhe
            this.showToast(res.message || 'Saved successfully');
          } else {
            this.saved.delete(k); // server ne mana kiya to wapas
            this.showToast(res.message || 'Could not save this grant. Please try again.', true);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Bookmark add error:', err);
          this.saving.delete(k);
          this.saved.delete(k);
          this.showToast('Could not save this grant. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  private removeGrant(g: GrantCardData): void {
    const k = String(g.id);
    const favoriteId = this.favoriteIds.get(k);

    // favoriteId nahi mili to detail API se uthao, phir remove
    if (!favoriteId) {
      this.resolveFavoriteIdThenRemove(g);
      return;
    }

    this.saving.add(k);
    this.saved.delete(k); // turant UI se hatao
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
          this.saving.delete(k);

          if (res?.successCode === 1) {
            this.favoriteIds.delete(k);
            this.favKnown.set(k, false);
            this.api.clearCache();
            this.showToast(res.message || 'Removed successfully');
          } else {
            this.saved.add(k); // server ne mana kiya to wapas saved
            this.showToast(res?.message || 'Could not remove this grant. Please try again.', true);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Bookmark remove error:', err);
          this.saving.delete(k);
          this.saved.add(k);
          this.showToast('Could not remove this grant. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  // favoriteId detail API se lao, mile to remove chalao (sirf ek baar try, loop nahi)
  private resolveFavoriteIdThenRemove(g: GrantCardData): void {
    const k = String(g.id);
    const slug = friendlyUrl(g.url);
    if (!slug) {
      this.showToast('Could not remove this grant. Please refresh the page and try again.', true);
      return;
    }

    this.saving.add(k);

    this.resolveMemberId()
      .pipe(
        switchMap((memberId) =>
          this.api.getUsGrantDetail({ friendlyURL: slug, memberId, referenceId: 0 }),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res: any) => {
          this.saving.delete(k);
          const r = res?.result ?? res;
          const favId = Number(r?.favoriteId ?? r?.bookmarkId ?? 0);
          if (favId) {
            this.favoriteIds.set(k, favId);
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
          this.saving.delete(k);
          this.showToast('Could not remove this grant. Please try again.', true);
        },
      });
  }

  // Right side notification popup (<app-noti-popup /> app.html me ek baar lagana hai).
  // Same toast 1.5 sec ke andar dobara na dikhe.
  private lastToast = '';
  private lastToastAt = 0;
  private showToast(msg: string, err = false, kind: 'info' | 'normal' = 'normal'): void {
    const now = Date.now();
    if (msg === this.lastToast && now - this.lastToastAt < 1500) return;
    this.lastToast = msg;
    this.lastToastAt = now;

    if (err) {
      this.noti.error(msg);
    } else if (kind === 'info') {
      this.noti.info(msg);
    } else {
      this.noti.success(msg);
    }
  }

  /* ---------- card actions ---------- */
  // Full details page: baaki pages ki tarah slug se (details page API friendlyURL se chalta hai)
  openGrant(g: GrantCardData): void {
    this.router.navigate(['/grant', friendlyUrl(g.url) || g.id]);
  }

  /* ---------- saved searches ---------- */
  private loadSaved(): SavedSearch[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      return JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]');
    } catch {
      return [];
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SAVED_KEY, JSON.stringify(this.savedSearches));
      }
    } catch {
      /* storage full / blocked: ignore */
    }
    // Baad me Api: this.api.saveSearch(...)
  }

  // Chip ka naam: jo jo lagaya hai uska short summary
  private describe(s: SearchBarValue, f: AdvancedFilterValue): string {
    const parts: string[] = [];
    if (s.ongoingGrants) parts.push('Ongoing grants');
    if (s.keyword.trim()) parts.push(`"${s.keyword.trim()}"`);
    if (s.closingSoon) parts.push(`Closing in ${this.closingDays} days`);
    if (this.postedRecent) parts.push(`Posted in last ${this.postedDays} days`);
    if (s.includeExpired) parts.push('Incl. expired');
    if (f.states.length)
      parts.push(f.states.length === 1 ? String(f.states[0]) : `${f.states.length} states`);
    if (f.areas.length)
      parts.push(f.areas.length === 1 ? String(f.areas[0]) : `${f.areas.length} areas`);
    if (f.donors.length)
      parts.push(f.donors.length === 1 ? String(f.donors[0]) : `${f.donors.length} donors`);
    if (f.grantSizes.length) parts.push(`${f.grantSizes.length} size`);
    if (f.grantTypes?.length && f.grantTypes.length !== ADV_GRANT_TYPES.length)
      parts.push(
        f.grantTypes.length === 1 ? String(f.grantTypes[0]) : `${f.grantTypes.length} types`,
      );
    // Closing / Posted option ki dates label me dobara na aayein
    if ((f.from || f.to) && !s.closingSoon && !this.postedRecent)
      parts.push(
        `${f.dateBy === 'deadline' ? 'Deadline' : 'Posted'} ${f.from || '…'} – ${f.to || '…'}`,
      );
    return parts.join(' · ');
  }

  saveSearch(): void {
    // Jo abhi screen par hai wo apply + save ho (Search dabana zaroori nahi)
    this.commit();

    const search = { ...this.applied };
    const filters = structuredClone(this.filters);
    const label = this.describe(search, filters);

    if (!label) {
      this.flash('Pehle koi keyword ya filter lagao, phir save karo');
      return;
    }

    this.fetch(); // label sahi hai, ab results refresh
    this.remember();

    if (this.savedSearches.some((x) => x.label === label)) {
      this.flash('Ye search pehle se saved hai');
      return;
    }

    this.savedSearches = [
      { id: String(Date.now()), label, search, filters, postedRecent: this.postedRecent },
      ...this.savedSearches,
    ];
    this.persist();
    this.flash('Search saved to Saved Searches');
  }

  applySaved(s: SavedSearch): void {
    let f = structuredClone(s.filters);
    f.grantTypes = f.grantTypes ?? [];
    // Purani saved search me type chip me save hota tha, use filter me daal do
    if (!f.grantTypes.length && s.search.type && s.search.type !== 'all') {
      f.grantTypes = [String(s.search.type)];
    }
    // Saare types select the = All Types (khaali)
    if (f.grantTypes.length === ADV_GRANT_TYPES.length) f.grantTypes = [];

    f = this.freshDates(f, s.search.closingSoon, !!s.postedRecent);

    this.search = { ...s.search, type: 'all' };
    this.filterCmp?.setFilter(f);
    this.postedRecent = !!s.postedRecent;
    this.draftTypes = [...f.grantTypes];
    this.commit();
    this.fetch();
    this.remember();
  }

  removeSaved(s: SavedSearch, ev: Event): void {
    ev.stopPropagation();
    this.savedSearches = this.savedSearches.filter((x) => x.id !== s.id);
    this.persist();
  }

  private flash(msg: string): void {
    this.savedMsg = msg;
    this.cdr.markForCheck();
    setTimeout(() => {
      this.savedMsg = '';
      this.cdr.markForCheck();
    }, 2500);
  }
}