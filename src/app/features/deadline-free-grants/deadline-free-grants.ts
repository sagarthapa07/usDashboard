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
import { Observable, Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import { DeadlineFreeGrantApiItem, DropdownItem, GrantCardData } from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';

// Filter bar ki values (is page me date filter nahi hai)
interface FreeFilter {
  state: DropdownItem[];
  area: DropdownItem[];
}

// Is page ke apne sort options
type FreeSort = 'new' | 'old' | 'title';

// Side panel me jo dikhana hai (API response se normalize hoke aata hai)
interface GrantDetailView {
  title: string;
  image: string;
  intro: string;
  contentHtml: string;
  amount: string;
  type: string;
  duration: string;
  donor: string;
  focusAreas: string[];
  locationLabel: string;
  locationFull: string;
  posted: string; // ISO
  linkUrl: string;
  eligibility: string[];
}

@Component({
  selector: 'app-deadline-free-grants',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, FilterDropdown],
  templateUrl: './deadline-free-grants.html',
  styleUrl: './deadline-free-grants.scss',
})
export class DeadlineFreeGrant implements OnInit {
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

  // Cookie se (login ke time save hua), ngOnInit me ek baar cache
  private memberId = 0; // numeric id -> detail + bookmark API
  private memberKey = ''; // encrypted key -> list API

  private readonly tones = [
    'blue',
    'red',
    'indigo',
    'gold',
    'pink',
    'slate',
    'green',
    'purple',
    'teal',
    'orange',
  ];

  /* =====================================================
     DATA
     ===================================================== */
  sortOptions: { key: FreeSort; label: string }[] = [
    { key: 'new', label: 'Newest first' },
    { key: 'old', label: 'Oldest first' },
    { key: 'title', label: 'Title: A to Z' },
  ];

  // List
  cards: GrantCardData[] = [];
  // getter ki jagah field (sort ek baar hota hai, har change detection me nahi)
  pagedCards: GrantCardData[] = [];
  totalItems = 0;
  // true se start, taaki SSR par empty state flash na ho
  loading = true;
  error = '';

  // Purani list request cancel karne ke liye
  private listSub?: Subscription;

  /* =====================================================
     PAGE KI STATE
     ===================================================== */
  draft: FreeFilter = { state: [], area: [] };
  applied: FreeFilter = { state: [], area: [] };

  sortKey: FreeSort = 'new';
  currentPage = 1;
  pageSize = 10;

  // Selection + detail
  selectedId: number | string | null = null;
  detail: GrantDetailView | null = null;
  detailLoading = false;
  detailError = false;
  detailErrMsg = ''; // sirf dev build me bharta hai (isDevMode)
  private detailCache = new Map<number | string, GrantDetailView>();

  // Mobile state (template / CSS me use hota hai)
  filtersOpen = false;
  detailOpen = false;
  private listScroll = 0;

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) STATE
     ===================================================== */
  // Jin grants ki save/remove request abhi chal rahi hai (double click na ho)
  private saving = new Set<number | string>();

  // grant slug -> favoriteId. Remove isi se hota hai.
  private favoriteIds = new Map<number | string, number>();

  // Server se pata chali favorite state (slug -> true/false)
  private favKnown = new Map<number | string, boolean>();

  // Is page me grant ki id slug hai, lekin AddBookmark ko numeric referenceId chahiye.
  // Wo detail API response se aati hai (slug -> numeric id).
  private referenceIds = new Map<number | string, number>();

  // Jin grants ka favorite-state / favoriteId re-fetch chal raha hai
  private refreshing = new Set<number | string>();

  // Dev build me: detail response ke id-jaise fields (referenceId na mile to toast me dikhte hain)
  private idHints = new Map<number | string, string>();

  ngOnInit(): void {
    if (this.isBrowser) {
      this.memberKey = this.auth.getMemberKey();

      // memberId pehle resolve hoga, phir list load
      // (taaki detail API ko sahi memberId jaye aur Saved status sahi aaye)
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
     LIST API
     ===================================================== */
  loadGrants(): void {
    // Purani request cancel (page / filter jaldi badalne par purana response overwrite na kare)
    this.listSub?.unsubscribe();

    const f = this.applied;

    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    this.listSub = this.api
      .getDeadlineFreeGrants({
        pageIndex: this.currentPage,
        pageSize: this.pageSize,
        userIp: this.userIp,
        memberId: this.memberKey,
        platform: 'NEW',
        viewType: 'GLOBAL',
        // API ko poora { id, name } object chahiye
        countries: f.state.map((s) => ({ id: s.id, name: s.name })),
        issues: f.area.map((a) => ({ id: a.id, name: a.name })),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (isDevMode() && res.grants?.length) {
            console.log('Deadline-free list item ke fields:', Object.keys(res.grants[0]));
          }

          // Favorite state: pehle server se jo pata chali, nahi to is session ki saved
          this.cards = (res.grants ?? []).map((g) => {
            const card = this.mapGrant(g);

            // List item me numeric grant id aaye (backend add kare) to wahi use karo
            const listRefId = this.extractReferenceId(g);
            if (listRefId) this.referenceIds.set(card.id, listRefId);

            card.isFav = this.favKnown.get(card.id) ?? this.favoriteIds.has(card.id);
            return card;
          });
          this.sortCards();

          // 1 page ho to asli count dikhao, warna "Showing 3 of 10" aata tha
          const pages = res.pageCount ?? 0;
          this.totalItems = pages <= 1 ? this.cards.length : pages * this.pageSize;
          this.loading = false;

          // Naye page par pehli grant select
          this.selectedId = this.pagedCards[0]?.id ?? null;
          this.detail = null;

          // Mobile par detail panel dikhta hi nahi (tap par seedha details page khulta hai),
          // to extra API call mat karo.
          if (!this.isMobile) this.loadDetail(this.selected);
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Deadline Free API error:', err);
          this.cards = [];
          this.pagedCards = [];
          this.totalItems = 0;
          this.selectedId = null;
          this.detail = null;
          this.error = 'Grants load nahi ho paye. Dubara try karo.';
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  private toType(category: string): GrantCardData['type'] {
    const known = ['Grant', 'Program', 'Fellowship', 'Scholarship'] as const;
    return known.find((k) => k.toLowerCase() === category.trim().toLowerCase()) ?? 'Grant';
  }

  // API me id nahi aati, isliye url ka slug hi id hai
  private mapGrant(g: DeadlineFreeGrantApiItem): GrantCardData {
    const id = this.friendlyUrl(g.url) || g.title;

    return {
      id,
      title: g.title.replace(/^"+/, '').trim(),
      donor: g.donorAgency.trim(),
      amount: g.grantSize,
      type: this.toType(g.category),
      category: g.category,
      state: this.stateFromTitle(g.title),
      posted: this.toIso(g.posted),
      deadline: '', // "Ongoing" -> toIso nahi karte, khali rakhte hain
      image: g.image,
      url: g.url,
      isNew: this.isToday(g.posted),
      isFav: false,
      icon: 'bi-geo-alt',
      tone: this.toneFor(String(id)),
    };
  }

  // String id se stable colour (har baar same grant ka same colour)
  private toneFor(key: string): string {
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return this.tones[h % this.tones.length];
  }

  /* =====================================================
     DETAIL API
     ===================================================== */
  // "opportunity/op/Some-Title" -> "Some-Title"
  private friendlyUrl(url?: string): string {
    return (url ?? '').split('?')[0].split('/').filter(Boolean).pop() ?? '';
  }

  // Debug text sirf dev build me user ko dikhta hai
  private dbg(msg: string): string {
    return isDevMode() ? msg : '';
  }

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

    const friendlyURL = this.friendlyUrl(g.url);
    if (!friendlyURL) {
      this.detail = null;
      this.detailLoading = false;
      this.detailError = true;
      this.detailErrMsg = this.dbg('friendlyURL empty, g.url = ' + g.url);
      this.cdr.markForCheck();
      return;
    }

    this.detail = null;
    this.detailLoading = true;
    this.detailError = false;
    this.detailErrMsg = '';
    this.cdr.markForCheck();

    this.api
      .getUsGrantDetail({ friendlyURL, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          // Favorite state + numeric referenceId hamesha apply karo (grant badal li ho tab bhi)
          this.applyFavFromDetail(g, res);

          // Beech me user ne dusri grant select kar li to ye response ignore
          if (this.selected?.id !== g.id) {
            this.cdr.markForCheck();
            return;
          }

          try {
            const wrapped = res?.result ? res : res?.grantTitle ? { result: res } : res;
            const view = this.mapDetail(wrapped);
            if (view) {
              this.detailCache.set(g.id, view);
              this.detail = view;
              this.detailError = false;
              this.detailErrMsg = '';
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

  private mapDetail(res: any): GrantDetailView | null {
    const r = res?.result;
    if (!r) return null;

    // Pehle grantStates (array) se, nahi to purani statestring se
    const stateNames: string[] = (r.grantStates ?? []).map((s: any) => s.stateName).filter(Boolean);
    const cityNames: string[] = (r.grantCities ?? []).map((c: any) => c.cityName).filter(Boolean);
    const fromString = this.parseStates(r.statestring, r.stcttype);

    let locationLabel = fromString.label;
    let locationFull = fromString.full;
    if (stateNames.length) {
      const head = stateNames.slice(0, 3).join(', ');
      const more = stateNames.length > 3 ? ` +${stateNames.length - 3} more` : '';
      locationLabel = head + more;
      locationFull = [...cityNames, ...stateNames].join(', ');
    }

    const focusAreas = [
      ...new Set(
        (r.grantFocusAreas ?? [])
          .map((f: any) => (f.subIssueName || f.issueName || '').trim())
          .filter(Boolean) as string[],
      ),
    ];

    const contentHtml: string = r.grantContent ?? '';
    const intro = (r.shortIntro ?? '').trim() || this.stripHtml(contentHtml).slice(0, 300);

    return {
      title: (r.grantTitle ?? '').trim(),
      image: r.grantLogoImage ?? '',
      intro,
      contentHtml,
      amount: r.grantSize || 'Not Available',
      type: r.grantType || 'Grant',
      duration: /not mentioned/i.test(r.grantDuration ?? '') ? '' : (r.grantDuration ?? ''),
      donor: (r.donorAgency ?? '').trim(),
      focusAreas,
      locationLabel,
      locationFull,
      posted: this.toIso(r.postDate ?? ''),
      linkUrl: r.linkUrl ?? '',
      eligibility: this.extractEligibility(contentHtml),
    };
  }

  // "[Alabama]-[Alaska]..." -> label ("All States" / "Texas, Ohio +3 more")
  private parseStates(stateString?: string, type?: string): { label: string; full: string } {
    const list = (stateString ?? '')
      .split(']-[')
      .map((s) => s.replace(/[\[\]]/g, '').trim())
      .filter(Boolean);

    if ((type ?? '').toUpperCase().includes('ALL STATES') || list.length >= 50) {
      return { label: 'All States', full: list.join(', ') };
    }
    if (!list.length) return { label: 'USA', full: '' };

    const head = list.slice(0, 3).join(', ');
    const more = list.length > 3 ? ` +${list.length - 3} more` : '';
    return { label: head + more, full: list.join(', ') };
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // grantContent me "Requirements" / "Eligibility" heading ke neeche ki lines nikalna
  private extractEligibility(html: string): string[] {
    if (!html) return [];

    const blocks = [...html.matchAll(/<(p|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)]
      .map((m) => ({ tag: m[1].toLowerCase(), raw: m[2], text: this.stripHtml(m[2]) }))
      .filter((b) => b.text);

    const isHeading = (b: { tag: string; raw: string }) =>
      /^h[1-6]$/.test(b.tag) || /^\s*<(strong|b)\b[^>]*>[\s\S]*<\/(strong|b)>\s*$/i.test(b.raw);

    const start = blocks.findIndex(
      (b) => isHeading(b) && /(eligib|requirement|who can apply|who may apply)/i.test(b.text),
    );
    if (start < 0) return [];

    const out: string[] = [];
    for (let i = start + 1; i < blocks.length; i++) {
      if (isHeading(blocks[i])) break;
      if (/^(for more (information|details)|visit|click here)/i.test(blocks[i].text)) continue;
      out.push(blocks[i].text);
    }
    return out;
  }

  /* =====================================================
     FAVORITE SYNC (detail API ke "isFavorite" se)
     ===================================================== */
  // Logged-out user (memberId nahi) ko block nahi karte.
  isFavKnown(g: GrantCardData): boolean {
    return !this.memberId || this.favKnown.has(g.id);
  }

  // Detail API response se numeric referenceId + isFavorite (+ favoriteId) apply karo
  private applyFavFromDetail(g: GrantCardData, raw: any): void {
    const r = raw?.result ?? raw;

    const refId = this.extractReferenceId(r);
    if (refId) {
      this.referenceIds.set(g.id, refId);
    } else if (isDevMode()) {
      // Dev me dikhao ki response me id-jaise kaun se fields hain (field naam confirm karne ke liye)
      const hint = this.describeIds(r);
      this.idHints.set(g.id, hint);
      console.warn('referenceId nahi mili. Detail response ke id fields:', hint);

      // Saare simple (text / number) fields, taaki dekh sako ki id kisi aur naam se to nahi aa rahi
      if (r && typeof r === 'object') {
        const flat = Object.fromEntries(
          Object.entries(r)
            .filter(([, v]) => v === null || ['string', 'number', 'boolean'].includes(typeof v))
            .map(([k, v]) => [k, typeof v === 'string' && v.length > 40 ? v.slice(0, 40) + '…' : v]),
        );
        console.warn('Detail response ke saare simple fields:', flat);
      }
    }

    // Save/remove chal raha hai: optimistic UI ko mat chhedo
    if (this.saving.has(g.id)) return;

    // Local state (save/remove ya pehle ka response) kisi purane response se zyada bharosemand hai.
    const known = this.favKnown.get(g.id);
    if (known !== undefined) {
      g.isFav = known;
      return;
    }

    if (!r || typeof r.isFavorite !== 'boolean') return;

    g.isFav = r.isFavorite;
    this.favKnown.set(g.id, r.isFavorite);

    // ⚠️ favoriteId ka field naam apne real response ke hisaab se confirm karo
    const favId = Number(r.favoriteId ?? r.bookmarkId ?? 0);
    if (r.isFavorite && favId) this.favoriteIds.set(g.id, favId);
    if (!r.isFavorite) this.favoriteIds.delete(g.id);
  }

  // "...Id" / "...ID" / "id" jaisa key hai?
  private isIdKey(k: string): boolean {
    return (
      k === 'id' ||
      /(Id|ID)$/.test(k) ||
      /^(grantid|opportunityid|fundingid|referenceid|recordid)$/i.test(k)
    );
  }

  // Detail response se numeric grant id nikalo.
  // Sirf wahi key lete hain jiske naam me grant / opportunity / funding / reference / record ho
  // (ya plain "id"). favoriteId, donorId, stateId jaise fields chhod dete hain,
  // taaki galat grant save na ho.
  private extractReferenceId(r: any): number {
    if (!r || typeof r !== 'object') return 0;

    const skip =
      /(favorite|bookmark|member|user|donor|agency|issue|state|city|country|focus|category|type|currency|image|status|owner|org|parent|sub)/i;

    let best = 0;
    let bestScore = 0;

    for (const [k, v] of Object.entries(r)) {
      if (!this.isIdKey(k) || skip.test(k)) continue;

      const isNum = typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v));
      const n = isNum ? Number(v) : 0;
      if (!(n > 0)) continue;

      const key = k.toLowerCase();
      const score =
        key === 'grantid'
          ? 5
          : key.includes('grant')
            ? 4
            : /(opportunit|fund)/.test(key)
              ? 3
              : /(reference|record)/.test(key)
                ? 2
                : key === 'id'
                  ? 1
                  : 0;

      if (score > bestScore) {
        best = n;
        bestScore = score;
      }
    }
    return best;
  }

  // Dev diagnostic: response ke id-jaise fields (ya koi na ho to saare keys)
  private describeIds(r: any): string {
    if (!r || typeof r !== 'object') return 'response khali hai';

    const ids = Object.entries(r)
      .filter(([k]) => this.isIdKey(k))
      .map(([k, v]) => `${k}=${typeof v === 'object' ? '[obj]' : v}`);

    return ids.length
      ? ids.join(', ')
      : 'koi id field nahi. keys: ' + Object.keys(r).slice(0, 30).join(', ');
  }

  // Favorite state pata nahi ho (detail API fail hui thi) to click par dobara fetch
  private refreshFav(g: GrantCardData): void {
    if (this.refreshing.has(g.id)) return;
    const slug = this.friendlyUrl(g.url);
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

    // Numeric id detail response se aati hai (is page me card ki id slug hai)
    const referenceId = this.referenceIds.get(g.id);
    if (!referenceId) {
      const hint = this.idHints.get(g.id) ?? '';
      console.error('referenceId missing for grant', g.id, hint);
      this.showToast(
        'Could not save this grant right now. Please try again later.' +
          this.dbg(hint ? ` [DEV id fields: ${hint}]` : ''),
        true,
      );
      return;
    }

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
                referenceId,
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
            // Success sirf successCode se maano. favoriteId optional hai.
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
        referenceId: 0,
        memberId: 0,
        recordType: '',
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
    const slug = this.friendlyUrl(g.url);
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
     DATE HELPERS
     ===================================================== */
  // "November 09, 2026" -> "2026-11-09" ("Ongoing" jaisa text '' dega)
  private toIso(text: string): string {
    const d = new Date(`${text} 12:00:00`);
    if (isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  // Local date (UTC se din ek idhar-udhar na ho)
  private get today(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  private isToday(text: string): boolean {
    return this.toIso(text) === this.today;
  }

  private stateFromTitle(title: string): string {
    const m =
      title.match(/\(([^)]+)\)\s*$/) ??
      title.match(/\s(?:in|-)\s+([A-Z][A-Za-z ]+?)(?:\s+\d{4})?$/);
    return m ? m[1].trim() : 'USA';
  }

  /* =====================================================
     SORT + SELECTION
     ===================================================== */
  // Sort sirf current page ke grants par. Data aane par aur sort badalne par ek baar chalta hai.
  private sortCards(): void {
    this.pagedCards = [...this.cards].sort((a, b) => {
      switch (this.sortKey) {
        case 'old':
          return (a.posted ?? '').localeCompare(b.posted ?? '');
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return (b.posted ?? '').localeCompare(a.posted ?? ''); // newest first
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
    return [f.state.length, f.area.length].filter(Boolean).length;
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
    this.currentPage = 1;
    this.filtersOpen = false;
    this.loadGrants();
  }

  onReset(): void {
    this.draft = { state: [], area: [] };
    this.applied = { ...this.draft };
    this.currentPage = 1;
    this.loadGrants();
  }

  onAdvanced(): void {
    console.log('Advanced Search'); // TODO: advanced search page ka route
  }

  onSort(v: FreeSort): void {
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

  // Full details page (same route jo "View Full Details" button use karta hai)
  onView(g: GrantCardData): void {
    // Details page API se chalta hai, isliye friendlyURL (slug) bhejo
    const slug = this.friendlyUrl(g.url);
    this.router.navigate(['/grant', slug || g.id]);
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