import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Inject,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';

import { ArticleAuthor, ArticleDetailItem, ArticleRecent } from '../../../datatype';
import {
  ARTICLE_DETAIL_TEXT,
  ARTICLE_ROUTE_DETAIL,
  ARTICLE_ROUTE_LIST,
  ARTICLE_ROUTE_SEARCH,
} from '../../core/mock-data';
import { ActivityService, num } from '../../core/activity.service';
import { Api } from '../../core/api';
import { NotiPopupService, NotiType } from '../../core/notipopup';

interface TocItem {
  index: number; // tocEls me kaunsa number
  label: string;
}

@Component({
  selector: 'app-article-detail',
  imports: [RouterLink],
  templateUrl: './article-detail.html',
  styleUrl: './article-detail.scss',
})
export class ArticleDetail implements OnInit {
  private activity = inject(ActivityService);
  private slug = '';

  constructor(
    private api: Api,
    private noti: NotiPopupService,
    private route: ActivatedRoute,
    private router: Router,
    private destroyRef: DestroyRef,
    @Inject(DOCUMENT) private doc: Document,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {}

  readonly text = ARTICLE_DETAIL_TEXT;
  readonly listRoute = ARTICLE_ROUTE_LIST;
  readonly searchRoute = ARTICLE_ROUTE_SEARCH;

  // Read time: 200 words / minute (baad me yahin se badal lena)
  private readonly WORDS_PER_MIN = 200;
  private readonly RECENT_COUNT = 5;

  // TOC: headings / bold lines na mile to lambe paragraphs se banao (false karo to box chhup jayega)
  private readonly TOC_FROM_PARAGRAPHS = true;
  private readonly TOC_MAX_PARAGRAPHS = 6;

  bodyEl = viewChild<ElementRef<HTMLElement>>('body');

  // API se aane wala data
  article = signal<ArticleDetailItem | null>(null);
  author = signal<ArticleAuthor | null>(null);
  recent = signal<ArticleRecent[]>([]);
  bodyHtml = signal(''); // article.text (links theek karke)
  toc = signal<TocItem[]>([]);
  readMinutes = signal(1);

  loading = signal(true);
  progress = signal(0); // reading progress bar (0-100)
  activeIdx = signal(-1);
  coverOk = signal(true);
  avatarOk = signal(true);

  // Favorite
  isFav = signal(false);
  private bookmarkId = signal('');
  private favBusy = false;

  // TOC ke har item ka asli element (scroll ke liye)
  private tocEls: HTMLElement[] = [];
  private loadSub?: Subscription;

  // SSR par window / document nahi hota, isliye browser check
  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  initials = computed(() =>
    (this.author()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .map((x) => x[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  // Bio "<p>-</p>" jaisi ho to dikhani nahi
  authorBio = computed(() => {
    const bio = this.plain(this.author()?.bio ?? '');
    return bio.length > 2 ? bio : '';
  });

  ngOnInit(): void {
    // URL ka :id badalte hi (More to read) article dobara load hota hai
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((p) => {
      this.load(p.get('id') ?? '');
    });
  }

  // TODO: memberId login wali cookie se decrypt karke lagana
  private memberId(): string {
    return 'q4kvSpcHhvH7Ldy5EfUsZA||';
  }

  // Notification (NotiPopupService). Service ka method naam alag ho to sirf yahin badalna.
  private notify(type: NotiType, title: string, message = ''): void {
    this.noti.show(type, title, message);
  }

  /* ---------- API ---------- */
  private load(slug: string): void {
    this.loadSub?.unsubscribe(); // purani request cancel
    this.slug = slug;
    this.loading.set(true);
    this.article.set(null);
    this.toc.set([]);
    this.tocEls = [];
    this.coverOk.set(true);
    this.avatarOk.set(true);

    if (!slug) {
      this.fail();
      return;
    }

    this.loadSub = this.api
      .getArticle(slug, this.memberId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const a = res?.status === 1 ? res.article : null;
          if (!a) {
            this.fail();
            return;
          }

          this.article.set(a);
          this.author.set(res.author ?? null);
          this.recent.set((res.recentArticles ?? []).slice(0, this.RECENT_COUNT));
          this.bodyHtml.set(this.prepare(a.text ?? ''));
          this.readMinutes.set(this.readTime(a.text ?? ''));
          this.isFav.set(!!res.isFavorite);
          this.bookmarkId.set(res.favorite?.id ?? '');
          this.activeIdx.set(-1);
          this.loading.set(false);

          this.doc.title = a.title + ' – GrantsforUS';

          // Neeche ka kaam sirf browser me, page render hone ke baad
          if (this.isBrowser) {
            this.doc.defaultView?.scrollTo(0, 0);
            this.activity.viewed({
              id: String(a.id),
              title: a.title,
              type: 'article',
              url: this.pageUrl,
            });
            // Pehle padh lo: onScroll() nayi jagah save kar deta hai
            const back = this.activity.resume('article', this.route);
            const y = back?.['slug'] === slug ? num(back['y'], 0, 1_000_000, 0) : 0;
            setTimeout(() => {
              this.buildToc();
              this.activity.restoreScroll(y);
              this.onScroll();
            });
          }
        },
        error: () => this.fail(),
      });
  }

  private get pageUrl(): string {
    return `${ARTICLE_ROUTE_DETAIL}/${encodeURIComponent(this.slug)}`;
  }

  // Kahan tak padha, dashboard ke "Continue Reading" ke liye
  private savePlace(y: number): void {
    const a = this.article();
    if (!a) return;
    this.activity.remember('article', {
      url: this.pageUrl,
      detail: a.title,
      note: `${Math.round(this.progress())}% read`,
      state: { slug: this.slug, y: Math.round(y) },
    });
  }

  private fail(): void {
    this.article.set(null);
    this.loading.set(false);
  }

  /* ---------- article HTML ready karna ---------- */
  // Links naye tab me kholna (download attribute hatana, Angular use strip karta hai)
  private prepare(raw: string): string {
    return raw.replace(/<a\s+([^>]*)>/gi, (_m, attrs: string) => {
      let clean = attrs;
      for (const name of ['download', 'target', 'rel']) {
        clean = clean.replace(
          new RegExp(`(^|\\s)${name}(\\s*=\\s*("[^"]*"|'[^']*'))?(?=\\s|$)`, 'gi'),
          '$1',
        );
      }
      return `<a target="_blank" rel="noopener noreferrer" ${clean.trim()}>`;
    });
  }

  // HTML se plain text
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

  private readTime(html: string): number {
    const words = this.plain(html).split(' ').filter(Boolean).length;
    return Math.max(1, Math.ceil(words / this.WORDS_PER_MIN));
  }

  /* ---------- TOC ("In this article") ---------- */
  // Render hue article se banta hai: 1) h2-h4  2) poori bold line wale paragraphs  3) lambe paragraphs
  private buildToc(): void {
    const root = this.bodyEl()?.nativeElement.querySelector<HTMLElement>('.ad-html');
    if (!root) return;

    const clean = (s: string | null) =>
      (s ?? '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

    const headings = Array.from(root.querySelectorAll<HTMLElement>('h2, h3, h4')).filter(
      (el) => clean(el.textContent).length > 0,
    );

    const paras = Array.from(root.querySelectorAll<HTMLElement>('p'));

    const boldLines = paras.filter((p) => {
      const only = p.children.length === 1 ? p.children[0] : null;
      const text = clean(p.textContent);
      return (
        !!only &&
        (only.tagName === 'STRONG' || only.tagName === 'B') &&
        clean(only.textContent) === text &&
        text.length >= 3 &&
        text.length <= 90
      );
    });

    const tiers: HTMLElement[][] = [headings, boldLines];
    if (this.TOC_FROM_PARAGRAPHS) {
      tiers.push(
        paras.filter((p) => clean(p.textContent).length >= 40).slice(0, this.TOC_MAX_PARAGRAPHS),
      );
    }

    const pick = tiers.find((t) => t.length >= 2) ?? headings;

    this.tocEls = pick;
    this.toc.set(
      pick.map((el, index) => ({
        index,
        label: this.shorten(clean(el.textContent), el.tagName === 'P' && pick !== boldLines),
      })),
    );
    this.activeIdx.set(pick.length ? 0 : -1);
  }

  // Paragraph se label banana ho to shuru ke 6 shabd
  private shorten(text: string, cut: boolean): string {
    if (!cut) return text;
    const words = text.split(' ');
    return words.length > 6 ? words.slice(0, 6).join(' ') + '…' : text;
  }

  /* ---------- reading progress + TOC highlight ---------- */
  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.isBrowser) return;
    const body = this.bodyEl()?.nativeElement;
    const win = this.doc.defaultView;
    if (!body || !win) return;

    const r = body.getBoundingClientRect();
    const total = r.height - win.innerHeight * 0.5;
    this.progress.set(Math.max(0, Math.min(1, (-r.top + 80) / Math.max(total, 1))) * 100);

    let on = this.tocEls.length ? 0 : -1;
    this.tocEls.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= 140) on = i;
    });
    this.activeIdx.set(on);
    this.savePlace(win.scrollY);
  }

  goToSection(index: number, event: Event): void {
    event.preventDefault();
    if (!this.isBrowser) return;
    const reduce = this.doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tocEls[index]?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  /* ---------- actions ---------- */
  // recentArticles ka url seedha slug hota hai, list wala "article/fa/slug" hota hai; dono chalte hain
  openArticle(url: string): void {
    const slug = url.split('/').filter(Boolean).pop();
    if (slug) this.router.navigate([ARTICLE_ROUTE_DETAIL, slug]);
  }

  toggleFav(): void {
    const a = this.article();
    if (!a || this.favBusy) return;

    // REMOVE
    if (this.isFav()) {
      const id = this.bookmarkId();
      if (!id) {
        this.notify('error', 'Could not remove', 'Please refresh the page and try again.');
        return;
      }
      this.isFav.set(false);
      this.favBusy = true;
      this.api
        .removeArticleBookmark({ id })
        .pipe(finalize(() => (this.favBusy = false)))
        .subscribe({
          next: (res) => {
            if (this.article()?.id !== a.id) return; // user dusre article par chala gaya
            if (res?.status === 1) {
              this.bookmarkId.set('');
              this.notify('info', 'Removed', res.message ?? '');
            } else {
              this.isFav.set(true);
              this.notify('error', 'Something went wrong', 'Please try again.');
            }
          },
          error: () => {
            if (this.article()?.id !== a.id) return;
            this.isFav.set(true);
            this.notify('error', 'Something went wrong', 'Please try again.');
          },
        });
      return;
    }

    // ADD
    this.isFav.set(true);
    this.favBusy = true;
    this.api
      .addArticleBookmark({
        memberId: this.memberId(),
        recordId: a.id,
        recordType: 'Article',
        timestamp: this.today(),
      })
      .pipe(finalize(() => (this.favBusy = false)))
      .subscribe({
        next: (res) => {
          if (this.article()?.id !== a.id) return;
          if (res?.status === 1) {
            this.bookmarkId.set(res.bookmark?.id ?? '');
            this.notify('success', 'Saved', res.message ?? '');
          } else {
            this.isFav.set(false);
            this.notify('error', 'Something went wrong', 'Please try again.');
          }
        },
        error: () => {
          if (this.article()?.id !== a.id) return;
          this.isFav.set(false);
          this.notify('error', 'Something went wrong', 'Please try again.');
        },
      });
  }

  async copyLink(): Promise<void> {
    if (!this.isBrowser) return;
    try {
      await navigator.clipboard.writeText(this.doc.location.href);
      this.notify('success', 'Link copied');
    } catch {
      this.notify('error', 'Copy failed', 'Please copy the link from the address bar.');
    }
  }

  print(): void {
    if (this.isBrowser) this.doc.defaultView?.print();
  }

  // "2026-11-19"
  private today(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
}