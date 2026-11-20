import { Component, DestroyRef, HostListener, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Observable,
  Subscription,
  catchError,
  finalize,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { CourseApiItem, CourseDetailResponse, CourseLesson } from '../../../datatype';
import {
  COURSE_DETAIL_TEXT,
  COURSE_QUICK_MINUTES,
  COURSE_ROUTE_DETAIL,
  COURSE_ROUTE_LIST,
  getCourseProgress,
  getInitials,
  setCourseProgress,
} from '../../core/mock-data';
import { Api } from '../../core/api';

// Page par dikhne wale course ka rup (API se bana hua)
interface CourseView {
  id: string;
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  trainer: {
    name: string;
    role: string;
    bio: string[];
    photo: string | null;
    tags: string[];
  };
}

// Sidebar "More courses" aur Previous / Next ke liye
interface RelItem {
  id: string;
  slug: string;
  title: string;
  trainer: string;
  minutes: number;
}

@Component({
  selector: 'app-course-detail',
  imports: [RouterLink],
  templateUrl: './course-detail.html',
  styleUrl: './course-detail.scss',
})
export class CourseDetail {
  private readonly api = inject(Api);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly text = COURSE_DETAIL_TEXT;
  readonly listRoute = COURSE_ROUTE_LIST;
  readonly pillLabel = 'Course';
  private readonly errText = 'Something went wrong. Please try again.';

  // API se aane wala data
  readonly course = signal<CourseView | null>(null);
  readonly loading = signal(true);
  private readonly allList = signal<RelItem[]>([]);
  private listCache: CourseApiItem[] | null = null;
  private loadSub?: Subscription;
  private listSub?: Subscription;

  // Colour theme (primary colour se, API me category nahi hai)
  readonly themeVars: Record<string, string> = {
    '--c': 'var(--primaryClr)',
    '--t': 'var(--primaryLightClr)',
    '--g1': 'color-mix(in srgb, var(--primaryClr) 82%, white)',
    '--g2': 'color-mix(in srgb, var(--primaryClr) 72%, black)',
  };

  readonly lessons = computed<CourseLesson[]>(() => {
    const c = this.course();
    return c ? [{ title: `${c.title} - SlideShow`, format: 'PDF slides', minutes: c.minutes }] : [];
  });
  readonly outcomes = signal<string[]>([]);
  readonly trainerInitials = computed(() => getInitials(this.course()?.trainer.name ?? ''));

  // Previous / next course (list ke order me)
  private readonly index = computed(() =>
    this.allList().findIndex((x) => x.slug === this.course()?.slug),
  );
  readonly prevCourse = computed(() => (this.index() > 0 ? this.allList()[this.index() - 1] : null));
  readonly nextCourse = computed(() =>
    this.index() >= 0 ? (this.allList()[this.index() + 1] ?? null) : null,
  );

  // Sidebar "More courses": pehle same trainer wale
  readonly related = computed(() => {
    const c = this.course();
    if (!c) return [];
    return this.allList()
      .filter((x) => x.slug !== c.slug)
      .sort(
        (x, y) => Number(y.trainer === c.trainer.name) - Number(x.trainer === c.trainer.name),
      )
      .slice(0, 3);
  });

  // Progress (is device ki) + saved (API se)
  readonly started = signal(false);
  readonly done = signal<number[]>([]);
  readonly saved = signal(false);
  private readonly bookmarkId = signal('');
  private favBusy = false;

  readonly pct = computed(() => {
    const n = this.lessons().length;
    return n ? Math.round((this.done().length / n) * 100) : 0;
  });
  readonly isComplete = computed(
    () => this.lessons().length > 0 && this.done().length >= this.lessons().length,
  );
  readonly unit = computed(() =>
    this.lessons().length > 1 ? this.text.lessonPlural : this.text.lessonSingular,
  );
  readonly progressText = computed(() =>
    this.text.progressText
      .replace('{n}', String(this.done().length))
      .replace('{total}', String(this.lessons().length))
      .replace('{unit}', this.unit()),
  );
  readonly startLabel = computed(() =>
    this.isComplete()
      ? this.text.btnReview
      : this.started() || this.done().length
        ? this.text.btnContinue
        : this.text.btnStart,
  );
  readonly ctaSub = computed(() =>
    this.text.ctaSub.replace('{min}', String(this.course()?.minutes ?? '')),
  );

  // "On this page"
  readonly tocItems = computed(() => [
    { id: 'cd-s0', label: this.text.introTitle },
    { id: 'cd-s1', label: this.text.learnTitle },
    { id: 'cd-s2', label: this.text.lessonsTitle },
    { id: 'cd-s3', label: this.text.trainerTitle },
  ]);

  // Scroll state + toast
  readonly readProgress = signal(0);
  readonly activeSection = signal('cd-s0');
  readonly toast = signal('');
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // URL ka :id (slug) badalte hi course dobara load hota hai
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((p) => {
      const raw = p.get('id') ?? '';
      let slug = raw;
      try {
        slug = decodeURIComponent(raw);
      } catch {
        /* galat encoding ho to jaisa hai waisa use karo */
      }
      this.load(slug);
    });

    this.destroyRef.onDestroy(() => {
      this.loadSub?.unsubscribe();
      this.listSub?.unsubscribe();
      clearTimeout(this.toastTimer);
    });
  }

  /* ---------- API ---------- */
  private load(slug: string): void {
    this.loadSub?.unsubscribe(); // purani request cancel
    this.loading.set(true);
    this.course.set(null);

    if (!slug) {
      console.warn('[CourseDetail] URL me slug nahi mila. Route "course/:id" hona chahiye.');
      this.loading.set(false);
      return;
    }

    // 1) Detail API turant chalti hai (list ka wait nahi)
    this.loadSub = this.api
      .getCourse(slug, this.memberId())
      .pipe(
        catchError((err) => {
          console.error('[CourseDetail] GetCourse failed', err);
          return of(null);
        }),
        // 2) Detail se course na mile to list me se dhundho
        switchMap((detail) => {
          const found = this.pickCourse(detail, slug);
          if (found) return of({ detail, raw: found });
          return this.loadList().pipe(
            map((list) => ({
              detail,
              raw: list.find((x) => this.sameSlug(this.slugOf(x), slug)) ?? null,
            })),
          );
        }),
      )
      .subscribe(({ detail, raw }) => {
        if (!raw) {
          this.loading.set(false);
          return;
        }

        const view = this.toView(raw);
        this.course.set(view);
        this.outcomes.set(this.outcomesOf(raw.intro));
        this.saved.set(!!detail?.isFavorite);
        this.bookmarkId.set(detail?.favorite?.id ?? '');

        // Is course ki progress (is device ki)
        const p = getCourseProgress(view.slug);
        this.started.set(p.started);
        this.done.set(p.done);

        this.loading.set(false);
        window.scrollTo({ top: 0 });
        setTimeout(() => this.onScroll());
      });

    // 3) Sidebar / prev-next ke liye list background me aati hai
    this.listSub?.unsubscribe();
    this.listSub = this.loadList().subscribe((list) =>
      this.allList.set(list.map((x) => this.toRel(x))),
    );
  }

  // GetCourse response me se is slug wala course nikalo (`course` ya `courses` array)
  private pickCourse(res: CourseDetailResponse | null, slug: string): CourseApiItem | null {
    if (res?.status !== 1) return null;
    if (res.course) return res.course;
    const items = res.courses ?? [];
    return (
      items.find((x) => this.sameSlug(this.slugOf(x), slug)) ??
      (items.length === 1 ? items[0] : null)
    );
  }

  // Sidebar / prev-next ke liye list (ek baar laake cache kar lete hain)
  private loadList(): Observable<CourseApiItem[]> {
    if (this.listCache) return of(this.listCache);
    return this.api
      .getCourses({
        ...this.baseInfo(),
        pageIndex: 1,
        pageSize: 50,
        searchText: '',
      })
      .pipe(
        map((res) => (res?.status === 1 ? (res.courses ?? []) : [])),
        catchError((err) => {
          console.error('[CourseDetail] CourseSearch failed', err);
          return of([] as CourseApiItem[]);
        }),
        tap((l) => {
          if (l.length) this.listCache = l;
        }),
      );
  }

  // Static (baad me cookie se aayega)
  private baseInfo() {
    return {
      userIp: '115.247.76.82',
      memberId: 'q4kvSpcHhvH7Ldy5EfUsZA||',
      platform: 'NEW',
      viewType: 'GLOBAL',
    };
  }

  // TODO: memberId login wali cookie se decrypt karke lagana
  private memberId(): string {
    return this.baseInfo().memberId;
  }

  /* ---------- mapping ---------- */
  // "courses/tc/using-generative-ai-..." => "using-generative-ai-..." (pehle ke 2 hisse hatao)
  private slugOf(c: CourseApiItem): string {
    const parts = (c.landingUrl ?? '').split('/').filter(Boolean);
    return (parts.length > 2 ? parts.slice(2).join('/') : parts.pop()) ?? '';
  }

  private sameSlug(a: string, b: string): boolean {
    return a.trim().toLowerCase() === b.trim().toLowerCase();
  }

  private minutesOf(c: CourseApiItem): number {
    return Number(c.studyTime) || Number(c.videoTime) || 0;
  }

  private toRel(c: CourseApiItem): RelItem {
    return {
      id: c.id,
      slug: this.slugOf(c),
      title: this.clean(c.title),
      trainer: c.trainer,
      minutes: this.minutesOf(c),
    };
  }

  private toView(c: CourseApiItem): CourseView {
    return {
      id: c.id,
      slug: this.slugOf(c),
      title: this.clean(c.title),
      summary: this.clean(c.intro),
      minutes: this.minutesOf(c),
      trainer: {
        name: c.trainer,
        role: '',
        bio: this.paragraphs(c.trainerBio),
        photo: c.trainerImage,
        tags: [],
      },
    };
  }

  // Intro ke vaakyon se "What you will learn" list
  private outcomesOf(intro: string): string[] {
    const text = this.clean(intro);
    const parts = text
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10);
    return parts.length ? parts.slice(0, 5) : text ? [text] : [];
  }

  // Trainer bio (HTML ho sakti hai) => paragraphs
  private paragraphs(html: string | null): string[] {
    if (!html) return [];
    return html
      .split(/<\/p>|<br\s*\/?>/i)
      .map((s) => this.plain(s))
      .filter((s) => s.length > 2);
  }

  private plain(html: string): string {
    return html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // API ke title me kabhi double space / tab aa jaata hai
  private clean(s: string | null): string {
    return (s ?? '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- helpers (template me use hote hain) ---------- */
  isQuick(c: CourseView): boolean {
    return c.minutes > 0 && c.minutes <= COURSE_QUICK_MINUTES;
  }

  isDone(i: number): boolean {
    return this.done().includes(i);
  }

  /* ---------- actions ---------- */
  start(): void {
    const c = this.course();
    if (!c) return;
    if (!this.started()) {
      this.started.set(true);
      this.persist(c.slug);
      this.showToast(this.text.toastStarted);
    }
    this.scrollToId('cd-s2');
  }

  toggleLesson(i: number): void {
    const c = this.course();
    if (!c) return;
    this.started.set(true);
    this.done.set(this.isDone(i) ? this.done().filter((x) => x !== i) : [...this.done(), i]);
    this.persist(c.slug);
    if (this.isComplete()) this.showToast(this.text.toastDone);
  }

  // Bookmark (API): add / remove
  toggleSave(): void {
    const c = this.course();
    if (!c || this.favBusy) return;

    // REMOVE  (payload: { id: bookmarkId })
    if (this.saved()) {
      const id = this.bookmarkId();
      if (!id) {
        this.showToast(this.errText);
        return;
      }
      this.saved.set(false);
      this.favBusy = true;
      this.api
        .removeResourceBookmark({ id })
        .pipe(finalize(() => (this.favBusy = false)))
        .subscribe({
          next: (res) => {
            if (this.course()?.id !== c.id) return; // user dusre course par chala gaya
            if (res?.status === 1) {
              this.bookmarkId.set('');
              this.showToast(this.text.toastUnsaved);
            } else {
              this.saved.set(true);
              this.showToast(this.errText);
            }
          },
          error: () => {
            if (this.course()?.id !== c.id) return;
            this.saved.set(true);
            this.showToast(this.errText);
          },
        });
      return;
    }

    // ADD  (response me bookmark.id aata hai, remove ke liye wahi chahiye)
    this.saved.set(true);
    this.favBusy = true;
    this.api
      .addResourceBookmark({
        memberId: this.memberId(),
        recordId: c.id,
        recordType: 'Course',
        timestamp: this.today(),
      })
      .pipe(finalize(() => (this.favBusy = false)))
      .subscribe({
        next: (res) => {
          if (this.course()?.id !== c.id) return;
          if (res?.status === 1) {
            this.bookmarkId.set(res.bookmark?.id ?? '');
            this.showToast(this.text.toastSaved);
          } else {
            this.saved.set(false);
            this.showToast(this.errText);
          }
        },
        error: () => {
          if (this.course()?.id !== c.id) return;
          this.saved.set(false);
          this.showToast(this.errText);
        },
      });
  }

  copyLink(): void {
    try {
      navigator.clipboard.writeText(location.href).then(
        () => this.showToast(this.text.linkCopied),
        () => this.showToast(this.text.copyFailed),
      );
    } catch {
      this.showToast(this.text.copyFailed);
    }
  }

  goTo(c: RelItem | null): void {
    if (c) this.router.navigate([COURSE_ROUTE_DETAIL, c.slug]);
  }

  scrollToSection(id: string, event: Event): void {
    event.preventDefault();
    this.scrollToId(id);
  }

  /* ---------- scroll: reading bar + "On this page" highlight ---------- */
  @HostListener('window:scroll')
  onScroll(): void {
    const body = document.getElementById('cd-body');
    if (!body) return;

    const r = body.getBoundingClientRect();
    const total = r.height - window.innerHeight * 0.5;
    this.readProgress.set(Math.max(0, Math.min(1, (-r.top + 80) / Math.max(total, 1))) * 100);

    let on = this.tocItems()[0].id;
    for (const item of this.tocItems()) {
      const el = document.getElementById(item.id);
      if (el && el.getBoundingClientRect().top <= 140) on = item.id;
    }
    this.activeSection.set(on);
  }

  /* ---------- private ---------- */
  private persist(slug: string): void {
    setCourseProgress(slug, { started: this.started(), done: this.done() });
  }

  private scrollToId(id: string): void {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 2400);
  }

  // "2026-11-20"
  private today(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
}