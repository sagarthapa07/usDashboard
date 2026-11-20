import { Component, ElementRef, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';

import { CourseApiItem, CourseListItem } from '../../../datatype';
import {
  COURSE_DEFAULT_PAGE_SIZE,
  COURSE_PAGE_TEXT,
  COURSE_QUICK_MINUTES,
  COURSE_ROUTE_DETAIL,
  getInitials,
} from '../../core/mock-data';
import { Api } from '../../core/api';
import { Pagination } from '../../shared/pagination/pagination';

@Component({
  selector: 'app-courses',
  imports: [Pagination],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
})
export class Courses implements OnInit, OnDestroy {
  constructor(
    private api: Api,
    private router: Router,
    private host: ElementRef<HTMLElement>,
  ) {
    // Search: user ruk jaye (400ms) tab hi API chalegi
    this.searchSub = this.search$.pipe(debounceTime(400), distinctUntilChanged()).subscribe(() => {
      this.page.set(1);
      this.load();
    });
  }

  // Text / config (mock-data.ts se)
  readonly text = COURSE_PAGE_TEXT;
  readonly errorText = 'Could not load courses.';
  readonly retryText = 'Retry';
  readonly initials = getInitials; // trainer avatar ke liye ("Gopal Kumar Jain" => "GJ")

  // Page ki state
  readonly items = signal<CourseListItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly query = signal('');
  readonly activeQuery = signal(''); // jis search text ka result abhi dikh raha hai
  readonly page = signal(1);
  readonly pageSize = signal(COURSE_DEFAULT_PAGE_SIZE);
  readonly total = signal(0); // total courses ka andaza

  // Image toot jaye to gradient + icon dikhao
  readonly brokenImgs = signal<string[]>([]);

  private search$ = new Subject<string>();
  private searchSub: Subscription;
  private loadSub?: Subscription;

  readonly totalCount = computed(() => this.total());
  readonly shownCount = computed(() => this.items().length);
  readonly noResults = computed(() => this.items().length === 0);

  // Sabse kam minutes wala course (sirf page 1 par, bina search ke)
  readonly featured = computed(() => {
    if (this.page() !== 1 || this.activeQuery()) return null;
    const list = this.items().filter((c) => c.minutes > 0);
    if (list.length < 2) return null;
    return list.reduce((a, b) => (b.minutes < a.minutes ? b : a));
  });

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

    this.loadSub = this.api
      .getCourses({
        ...this.baseInfo(),
        pageIndex: p,
        pageSize: size,
        searchText: q,
      })
      .subscribe({
        next: (res) => {
          if (res?.status !== 1) {
            this.fail();
            return;
          }
          const list = (res.courses ?? []).map((c) => this.toCard(c));
          const pages = Math.max(1, res.pageCount ?? 1);

          this.items.set(list);
          this.activeQuery.set(q);
          // Server sirf pageCount deta hai: last page par exact, baaki me pageCount x size
          this.total.set(p >= pages ? (pages - 1) * size + list.length : pages * size);
          this.loading.set(false);
        },
        error: () => this.fail(),
      });
  }

  private fail(): void {
    this.items.set([]);
    this.total.set(0);
    this.error.set(true);
    this.loading.set(false);
  }

  // Har request ka common data (static, baad me cookie se aayega)
  private baseInfo() {
    return {
      userIp: '115.247.76.82',
      memberId: 'q4kvSpcHhvH7Ldy5EfUsZA||',
      platform: 'NEW',
      viewType: 'GLOBAL',
    };
  }

  /* ---------- mapping ---------- */
  private toCard(c: CourseApiItem): CourseListItem {
    const slug = c.landingUrl.split('/').filter(Boolean).pop() ?? c.landingUrl;
    const minutes = Number(c.studyTime) || Number(c.videoTime) || 0;
    return {
      id: c.id,
      slug,
      title: this.clean(c.title),
      summary: this.clean(c.intro),
      image: c.image,
      trainer: c.trainer,
      minutes,
      quick: minutes > 0 && minutes <= COURSE_QUICK_MINUTES,
      variant: this.hash(c.id) % 3,
    };
  }

  // API ke title me kabhi double space / tab aa jaata hai
  private clean(s: string | null): string {
    return (s ?? '').replace(/\s+/g, ' ').trim();
  }

  private hash(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  /* ---------- helpers (template me use hote hain) ---------- */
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
  open(c: CourseListItem): void {
    this.router.navigate([COURSE_ROUTE_DETAIL, c.slug]);
  }
}