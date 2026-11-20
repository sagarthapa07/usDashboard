import { Component, ElementRef, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router } from '@angular/router';
import {
  Subject,
  Subscription,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  forkJoin,
  of,
} from 'rxjs';

import { ArticleApiItem, ArticleCard, ArticleCategory } from '../../../datatype';
import {
  ARTICLE_CATEGORIES,
  ARTICLE_DEFAULT_PAGE_SIZE,
  ARTICLE_FEATURED_COUNT,
  ARTICLE_FIRST_PAGE_GRID,
  ARTICLE_PAGE_TEXT,
  ARTICLE_ROUTE_DETAIL,
} from '../../core/mock-data';
import { Api } from '../../core/api';
import { Pagination } from '../../shared/pagination/pagination';

@Component({
  selector: 'app-articles',
  imports: [NgTemplateOutlet, Pagination],
  templateUrl: './articles.html',
  styleUrl: './articles.scss',
})
export class Articles implements OnInit, OnDestroy {
  constructor(
    private api: Api,
    private router: Router,
    private host: ElementRef<HTMLElement>,
  ) {
    // Search: user ruk jaye (400ms) tab hi API chalegi
    this.searchSub = this.search$
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => {
        this.page.set(1);
        this.load();
      });
  }

  // Text / config (mock-data.ts se)
  readonly text = ARTICLE_PAGE_TEXT;
  readonly pillLabel = 'Article';
  readonly errorText = 'Articles load nahi ho paye.';
  readonly retryText = 'Retry';

  // Read time: 200 words / minute (baad me yahin se badal lena)
  private readonly WORDS_PER_MIN = 200;

  // Page 1 (bina search) pe baaki pages se kitne item zyada hote hain (16 - 15 = 1)
  private readonly FIRST_EXTRA =
    ARTICLE_FEATURED_COUNT + ARTICLE_FIRST_PAGE_GRID - ARTICLE_DEFAULT_PAGE_SIZE;

  // Colour themes (category wale colours ko hi rotate karte hain)
  private readonly themes: ArticleCategory[] = ARTICLE_CATEGORIES.filter((c) => c.key !== 'all');

  // Page ki state
  readonly items = signal<ArticleCard[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly query = signal('');
  readonly activeQuery = signal(''); // jis search text ka result abhi dikh raha hai
  readonly page = signal(1);
  readonly pageSize = signal(ARTICLE_DEFAULT_PAGE_SIZE);
  readonly total = signal(0); // total articles ka andaza

  // Favorites
  readonly favIds = signal<string[]>([]);
  private bookmarkIds = new Map<string, string>(); // article id -> bookmark id (remove ke liye)
  private busy = new Set<string>(); // jiski API chal rahi hai, uska dobara click ignore

  // Image toot jaye to gradient + icon dikhao
  readonly brokenImgs = signal<string[]>([]);

  private search$ = new Subject<string>();
  private searchSub: Subscription;
  private loadSub?: Subscription;

  // "Showing X of Y" ke liye
  readonly totalCount = computed(() => this.total());

  // <app-pagination> ko ye do (page 1 pe 1 item extra hai, isliye total me se 1 kam)
  readonly pagerTotal = computed(() =>
    this.activeQuery() ? this.total() : Math.max(0, this.total() - this.FIRST_EXTRA),
  );

  // Featured block sirf pehle page par aur bina search ke
  readonly hasFeatured = computed(
    () =>
      this.page() === 1 && !this.activeQuery() && this.items().length > ARTICLE_FEATURED_COUNT,
  );
  readonly featured = computed(() =>
    this.hasFeatured() ? this.items().slice(0, ARTICLE_FEATURED_COUNT) : [],
  );
  readonly rest = computed(() =>
    this.hasFeatured() ? this.items().slice(ARTICLE_FEATURED_COUNT) : this.items(),
  );
  readonly showFeatured = computed(() => this.featured().length > 0);
  readonly noResults = computed(() => this.items().length === 0);
  readonly shownCount = computed(() => this.items().length);

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.loadSub?.unsubscribe();
    this.searchSub.unsubscribe();
  }

  /* ---------- API ---------- */
  load(): void {
    this.loadSub?.unsubscribe(); // purani request cancel
    this.loading.set(true);
    this.error.set(false);

    const q = this.query().trim();
    const size = this.pageSize();
    const p = this.page();

    // Is page ko items ki list me kahan se (start) kitne (len) chahiye
    // - Search ya page 2+ : seedha size ke blocks (page 1 ke 16 ke baad se)
    // - Page 1 (bina search): 3 featured + 13 grid = size + FIRST_EXTRA
    const firstLen = size + this.FIRST_EXTRA;
    let start: number;
    let len: number;
    if (q) {
      start = (p - 1) * size;
      len = size;
    } else if (p === 1) {
      start = 0;
      len = firstLen;
    } else {
      start = firstLen + (p - 2) * size;
      len = size;
    }

    // API page-number based hai (size ke blocks). Jitne API pages is range ko cover karte hain wo mango.
    const firstApiPage = Math.floor(start / size) + 1;
    const lastApiPage = Math.floor((start + len - 1) / size) + 1;
    const apiPages: number[] = [];
    for (let i = firstApiPage; i <= lastApiPage; i++) apiPages.push(i);

    const calls = apiPages.map((idx) =>
      this.api
        .getLatestArticles({
          ...this.baseInfo(),
          pageIndex: idx,
          pageSize: size,
          searchText: q,
        })
        .pipe(catchError(() => of(null))),
    );

    this.loadSub = forkJoin(calls).subscribe((results) => {
      const first = results[0];
      if (!first || first.status !== 1) {
        this.fail();
        return;
      }

      // Saare API pages ke articles jod ke, apna hissa kaat lo
      const all: ArticleApiItem[] = results.flatMap((r) =>
        r && r.status === 1 ? (r.articles ?? []) : [],
      );
      const offset = start - (firstApiPage - 1) * size;
      const slice = all.slice(offset, offset + len);

      const pageCount = Math.max(1, first.pageCount ?? 1);

      // Total ka andaza: last API page mil gaya to exact, warna pageCount x size
      let lastOk = 0;
      results.forEach((r, i) => {
        if (r && r.status === 1) lastOk = i;
      });
      const lastRes = results[lastOk];
      const lastIdx = firstApiPage + lastOk;
      const total =
        lastIdx >= pageCount
          ? (pageCount - 1) * size + (lastRes?.articles?.length ?? 0)
          : pageCount * size;

      this.items.set(slice.map((a) => this.toCard(a)));
      this.total.set(total);
      this.activeQuery.set(q);

      // Backend favorite/bookmarkId bheje to heart pehle se bhara dikhe
      slice.forEach((a) => {
        if (a.favorite && !this.isFav(a.url)) {
          this.favIds.update((l) => [...l, a.url]);
        }
        if (a.bookmarkId) this.bookmarkIds.set(a.url, a.bookmarkId);
      });

      this.loading.set(false);
    });
  }

  private fail(): void {
    this.items.set([]);
    this.total.set(0);
    this.error.set(true);
    this.loading.set(false);
  }

  // Har request ka common data
  // TODO: memberId login wali cookie se decrypt karke lagana, userIp bhi
  private baseInfo() {
    return {
      userIp: '115.247.76.82',
      memberId: 'q4kvSpcHhvH7Ldy5EfUsZA||',
      platform: 'NEW',
      viewType: 'LOCAL',
    };
  }

  /* ---------- mapping ---------- */
  private toCard(a: ArticleApiItem): ArticleCard {
    const h = this.hash(a.url);
    return {
      id: a.url,
      slug: a.url.split('/').filter(Boolean).pop() ?? a.url,
      url: a.url,
      title: a.title,
      summary: (a.intro ?? '').trim(),
      coverImg: a.image,
      posted: a.posted,
      readMinutes: this.readTime(a.intro),
      variant: h % 3,
      theme: this.themes[h % this.themes.length] ?? ARTICLE_CATEGORIES[0],
      recordId: a.recordId,
      bookmarkId: a.bookmarkId,
    };
  }

  private readTime(text: string): number {
    const words = (text ?? '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / this.WORDS_PER_MIN));
  }

  private hash(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  /* ---------- helpers (template me use hote hain) ---------- */
  isFav(id: string): boolean {
    return this.favIds().includes(id);
  }

  isBroken(id: string): boolean {
    return this.brokenImgs().includes(id);
  }

  onImgError(id: string): void {
    this.brokenImgs.update((l) => (l.includes(id) ? l : [...l, id]));
  }

  /* ---------- filter actions ---------- */
  onSearch(value: string): void {
    this.query.set(value); // input me turant dikhe
    this.search$.next(value.trim()); // API debounce ke baad
  }

  // shared <app-pagination> se aate hain
  goTo(p: number): void {
    this.page.set(p);
    this.load();
    this.host.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onPageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.load();
  }

  /* ---------- actions ---------- */
  open(a: ArticleCard): void {
    this.router.navigate([ARTICLE_ROUTE_DETAIL, a.slug]);
  }

  toggleFav(a: ArticleCard, event: Event): void {
    event.stopPropagation(); // card open na ho
    if (this.busy.has(a.id)) return;

    if (this.isFav(a.id)) {
      // REMOVE
      const bookmarkId = this.bookmarkIds.get(a.id) ?? a.bookmarkId;
      if (!bookmarkId) {
        console.warn('Bookmark id nahi mili, remove nahi ho sakta:', a.id);
        return;
      }
      this.setFav(a.id, false);
      this.busy.add(a.id);
      this.api
        .removeArticleBookmark({ id: bookmarkId })
        .pipe(finalize(() => this.busy.delete(a.id)))
        .subscribe({
          next: (res) => {
            if (res?.status === 1) this.bookmarkIds.delete(a.id);
            else this.setFav(a.id, true);
          },
          error: () => this.setFav(a.id, true),
        });
      return;
    }

    // ADD
    if (!a.recordId) {
      console.warn('recordId list response me nahi aaya, bookmark nahi ho sakta:', a.id);
      return;
    }
    this.setFav(a.id, true);
    this.busy.add(a.id);
    this.api
      .addArticleBookmark({
        memberId: this.baseInfo().memberId,
        recordId: a.recordId,
        recordType: 'Article',
        timestamp: this.today(),
      })
      .pipe(finalize(() => this.busy.delete(a.id)))
      .subscribe({
        next: (res) => {
          if (res?.status === 1) {
            if (res.bookmark?.id) this.bookmarkIds.set(a.id, res.bookmark.id);
          } else {
            this.setFav(a.id, false);
          }
        },
        error: () => this.setFav(a.id, false),
      });
  }

  private setFav(id: string, on: boolean): void {
    this.favIds.update((list) =>
      on ? (list.includes(id) ? list : [...list, id]) : list.filter((x) => x !== id),
    );
  }

  // "2026-11-19"
  private today(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
}