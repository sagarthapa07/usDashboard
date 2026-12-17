import {
  Component,
  DestroyRef,
  ElementRef,
  Inject,
  OnDestroy,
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

import {
  WebinarDetailAuthor,
  WebinarDetailItem,
  WebinarDetailRecent,
  WebinarStatus,
} from '../../../datatype';
import {
  WEBINAR_DETAIL_TEXT,
  WEBINAR_ROUTE_DETAIL,
  WEBINAR_ROUTE_LIST,
  WEBINAR_ROUTE_VIDEOS,
} from '../../core/mock-data';
import { ActivityService } from '../../core/activity.service';
import { Api } from '../../core/api';
import { NotiPopupService, NotiType } from '../../core/notipopup';

/* =====================================================
   API ke "text" HTML ko clean sections me todna
   (API me Objectives / Subjects / Trainer sab ek hi <ul> me aate hain,
   isliye HTML ko seedha dikhane ke bajay text me badal ke parse karte hain)
   ===================================================== */
type SectionKey = 'aim' | 'objectives' | 'subjects' | 'trainer';

interface ParsedWebinar {
  aim: string[];
  objectives: string[];
  subjects: string[];
  trainer: string[];
  startMs: number; // 0 = date nahi mili
  endMs: number;
  registerUrl: string;
  timeUrl: string;
}

interface TocItem {
  id: string;
  label: string;
}

const EMPTY_PARSED: ParsedWebinar = {
  aim: [],
  objectives: [],
  subjects: [],
  trainer: [],
  startMs: 0,
  endMs: 0,
  registerUrl: '',
  timeUrl: '',
};

// Time me end na mile (ya galat ho) to itne minute maan lo
const DEFAULT_MINUTES = 60;
const MAX_MINUTES = 240;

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

const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  quot: '"',
  lt: '<',
  gt: '>',
  apos: "'",
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…',
};

// Section ke heading jo text me bold line ke roop me aate hain
const HEADINGS: [SectionKey, RegExp][] = [
  ['aim', /^aim\s*:?$/i],
  ['objectives', /^(webinar\s+)?objectives?\s*:?$/i],
  ['subjects', /^(subjects?(\s+covered)?|topics?\s+covered)\s*:?$/i],
  ['trainer', /^(webinar\s+)?(trainer|speaker|presenter)s?\s*:?$/i],
];

function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_m, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m);
}

// HTML => saaf lines (list item ki line "• " se shuru hoti hai)
function toLines(html: string): string[] {
  const text = (html ?? '')
    // literal "\r\n\t" (escaped text) aur asli newline/tab dono ko space bana do,
    // taaki ek paragraph beech me na tute
    .replace(/\\r\\n|\\r|\\n|\\t/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li(\s[^>]*)?>/gi, '\n• ')
    .replace(/<\/(p|li|ul|ol|div|h[1-6])>/gi, '\n')
    .replace(/<(p|ul|ol|div|h[1-6])(\s[^>]*)?>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  return decode(text)
    .split('\n')
    .map((l) => l.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l && l !== '•');
}

// Article text ko jaisa hai waisa dikhane ke liye saaf karna:
// Date/Time + register links hatao, Aim se shuru karo
function cleanBody(raw: string): string {
  let h = (raw ?? '').replace(/\\r\\n|\\r|\\n|\\t/g, ' ').replace(/[\r\n\t]+/g, ' ');

  // Intro (Date / Time / links) Aim se pehle hota hai: wo hata do
  const aim = h.search(/<(strong|b)>\s*aim\s*:?\s*(?:&nbsp;|\s)*<\/\1>/i);
  if (aim >= 0) h = '<p>' + h.slice(aim);

  h = h
    .replace(/<(strong|b)>\s*(date|time)\s*:\s*<\/\1>[^<]*(<br\s*\/?>)?/gi, '')
    .replace(
      /<a\b[^>]*>\s*(?:click here to register|check your local timings?)[^<]*<\/a>/gi,
      '',
    )
    .replace(/(<br\s*\/?>\s*)+(?=<\/(li|p|div)>)/gi, '');

  return h;
}

function monthIndex(name: string): number {
  const n = name.toLowerCase();
  if (n.length < 3) return -1;
  return MONTHS.findIndex((m) => m === n || m.slice(0, 3) === n.slice(0, 3));
}

// "Thursday, 24 September 2026" ya "September 24, 2026"
function parseDate(s: string): { y: number; m: number; d: number } | null {
  let m = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?,?\s+(\d{4})/);
  if (m) {
    const mo = monthIndex(m[2]);
    if (mo >= 0) return { y: Number(m[3]), m: mo, d: Number(m[1]) };
  }
  m = s.match(/([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/);
  if (m) {
    const mo = monthIndex(m[1]);
    if (mo >= 0) return { y: Number(m[3]), m: mo, d: Number(m[2]) };
  }
  return null;
}

// "11:00 AM GMT to 12:00 PM GMT" => start / end (minutes, din ke hisaab se)
function parseTime(s: string): { start: number; end: number | null } | null {
  const hits = [...s.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi)];
  if (!hits.length) return null;
  const toMin = (h: RegExpMatchArray) =>
    ((Number(h[1]) % 12) + (h[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(h[2] ?? 0);
  return { start: toMin(hits[0]), end: hits[1] ? toMin(hits[1]) : null };
}

function parseWebinarText(html: string): ParsedWebinar {
  const sections: Record<SectionKey, string[]> = {
    aim: [],
    objectives: [],
    subjects: [],
    trainer: [],
  };
  const intro: string[] = [];
  let cur: SectionKey | 'intro' = 'intro';

  for (const line of toLines(html)) {
    const bare = line.replace(/^•\s*/, '');

    const head = HEADINGS.find(([, re]) => re.test(bare));
    if (head) {
      cur = head[0];
      continue;
    }

    // In lines ko dikhane ki zarurat nahi (buttons / facts me alag se aate hain)
    if (/click here to register|check your local timings?/i.test(bare)) continue;

    if (cur === 'intro') intro.push(bare);
    else sections[cur].push(bare);
  }

  // Date / time (intro me "Date: ..." aur "Time: ...")
  const introText = intro.join('\n');
  const dateStr = introText.match(/date\s*:\s*([^\n]+?)(?=\s+time\s*:|\n|$)/i)?.[1] ?? '';
  const timeStr = introText.match(/time\s*:\s*([^\n]+)/i)?.[1] ?? '';

  let startMs = 0;
  let endMs = 0;
  const d = parseDate(dateStr);
  if (d) {
    const t = parseTime(timeStr);
    startMs = Date.UTC(d.y, d.m, d.d) + (t?.start ?? 0) * 60000;
    let minutes = DEFAULT_MINUTES;
    if (t?.end != null) {
      const diff = t.end - t.start;
      if (diff > 0 && diff <= MAX_MINUTES) minutes = diff;
    }
    endMs = startMs + minutes * 60000;
  }

  // Links
  const hrefs = [...html.matchAll(/<a\s[^>]*href\s*=\s*"([^"]+)"/gi)].map((m) => decode(m[1]));
  const registerUrl = hrefs.find((h) => /register|zoom\.us|eventbrite/i.test(h)) ?? '';
  const timeUrl = hrefs.find((h) => /timeanddate/i.test(h)) ?? '';

  return { ...sections, startMs, endMs, registerUrl, timeUrl };
}

@Component({
  selector: 'app-webinar-detail',
  imports: [RouterLink],
  templateUrl: './webinar-detail.html',
  styleUrl: './webinar-detail.scss',
})
export class WebinarDetail implements OnInit, OnDestroy {
  private activity = inject(ActivityService);

  constructor(
    private api: Api,
    private noti: NotiPopupService,
    private route: ActivatedRoute,
    private router: Router,
    private destroyRef: DestroyRef,
    @Inject(DOCUMENT) private doc: Document,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {}

  readonly text = WEBINAR_DETAIL_TEXT;
  readonly listRoute = WEBINAR_ROUTE_LIST;
  readonly localTimeLabel = 'Check your local time';

  private readonly RECENT_COUNT = 5;

  bodyEl = viewChild<ElementRef<HTMLElement>>('body');

  // API se aane wala data
  article = signal<WebinarDetailItem | null>(null);
  author = signal<WebinarDetailAuthor | null>(null);
  recent = signal<WebinarDetailRecent[]>([]);
  parsed = signal<ParsedWebinar>(EMPTY_PARSED);
  rawHtml = signal(''); // sections na mile to ye dikhega

  loading = signal(true);
  progress = signal(0);
  activeId = signal('');
  coverOk = signal(true);
  avatarOk = signal(true);

  // Countdown ke liye har second badalta "abhi ka time" (sirf browser me)
  readonly now = signal(Date.now());
  private timer: ReturnType<typeof setInterval> | undefined;
  private onScrollBound = () => this.onScroll();

  // Favorite
  isFav = signal(false);
  private bookmarkId = signal('');
  private favBusy = false;

  private loadSub?: Subscription;

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  /* ---------- computed ---------- */
  readonly startMs = computed(() => this.parsed().startMs);
  readonly endMs = computed(() => this.parsed().endMs);
  readonly registerUrl = computed(() => this.parsed().registerUrl);
  readonly timeUrl = computed(() => this.parsed().timeUrl);

  // upcoming = shuru nahi hua, live = chal raha hai, recorded = khatam (ya date nahi mili)
  readonly status = computed<WebinarStatus>(() => {
    const s = this.startMs();
    if (!s) return 'recorded';
    const n = this.now();
    if (n < s) return 'upcoming';
    if (n < this.endMs()) return 'live';
    return 'recorded';
  });

  readonly statusBadge = computed(() => {
    const s = this.status();
    return s === 'upcoming'
      ? this.text.badgeUpcoming
      : s === 'live'
        ? this.text.badgeLive
        : this.text.badgeRecorded;
  });

  readonly registerLabel = computed(() =>
    this.status() === 'recorded' ? this.text.btnWatch : this.text.btnRegister,
  );

  readonly countdown = computed(() => {
    const secs = Math.max(0, Math.floor((this.startMs() - this.now()) / 1000));
    const pad = (n: number) => (n < 10 ? '0' + n : String(n));
    return {
      d: String(Math.floor(secs / 86400)),
      h: pad(Math.floor((secs % 86400) / 3600)),
      m: pad(Math.floor((secs % 3600) / 60)),
      s: pad(secs % 60),
    };
  });

  readonly title = computed(() => this.cleanTitle(this.article()?.title ?? ''));

  readonly initials = computed(() =>
    (this.author()?.name ?? '')
      .replace(/^(Dr|Prof|MSc)\.?\s+/i, '')
      .split(' ')
      .filter(Boolean)
      .map((x) => x[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  // Author ki bio paragraphs me (HTML hata ke). "-" jaisi ho to khali
  readonly authorBioParas = computed(() =>
    toLines(this.author()?.bio ?? '').filter((l) => l.length > 2),
  );

  // Author ki bio ke wo paragraphs jo text ke trainer section me pehle se nahi hain
  readonly bioExtra = computed(() => {
    const bio = this.authorBioParas();
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const textKey = norm(this.parsed().trainer.join(' '));
    return bio.filter((b) => {
      const k = norm(b).slice(0, 60);
      return k.length < 10 || !textKey.includes(k);
    });
  });

  // "On this page" me sirf wahi sections jo hain
  readonly toc = computed<TocItem[]>(() => {
    const p = this.parsed();
    const list: TocItem[] = [];
    if (p.aim.length) list.push({ id: 'wd-aim', label: this.text.aimTitle });
    if (p.objectives.length) list.push({ id: 'wd-objectives', label: this.text.objectivesTitle });
    if (p.subjects.length) list.push({ id: 'wd-subjects', label: this.text.subjectsTitle });
    if (p.trainer.length) list.push({ id: 'wd-trainer', label: this.text.trainerTitle });
    else if (this.author() && this.bioExtra().length) {
      list.push({ id: 'wd-author', label: this.text.trainerTitle });
    }
    return list;
  });

  // Google Calendar link
  readonly calendarUrl = computed(() => {
    if (!this.startMs()) return '';
    const fmt = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: 'Webinar: ' + this.title(),
      dates: fmt(this.startMs()) + '/' + fmt(this.endMs()),
      details: 'GrantsforUS webinar',
    });
    return 'https://calendar.google.com/calendar/render?' + params.toString();
  });

  ngOnInit(): void {
    // SSR par timers / listeners nahi chahiye, isliye sirf browser me
    if (this.isBrowser) {
      this.timer = setInterval(() => this.now.set(Date.now()), 1000);
      // capture = true: window ho ya andar ka koi container, har scroll pakadta hai
      this.doc.addEventListener('scroll', this.onScrollBound, true);
    }

    // URL ka :id badalte hi (More webinars) dobara load hota hai
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((p) => {
      this.load(p.get('id') ?? '');
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    this.loadSub?.unsubscribe();
    if (this.isBrowser) this.doc.removeEventListener('scroll', this.onScrollBound, true);
  }

  // TODO: memberId login wali cookie se decrypt karke lagana
  private memberId(): string {
    return 'q4kvSpcHhvH7Ldy5EfUsZA||';
  }

  private notify(type: NotiType, title: string, message = ''): void {
    this.noti.show(type, title, message);
  }

  /* ---------- API ---------- */
  private load(param: string): void {
    this.loadSub?.unsubscribe();
    this.loading.set(true);
    this.article.set(null);
    this.parsed.set(EMPTY_PARSED);
    this.rawHtml.set('');
    this.activeId.set('');
    this.coverOk.set(true);
    this.avatarOk.set(true);

    // "article/fa/slug" ya seedha "slug": article/fa/ skip karke last part
    const slug = param.split('/').filter(Boolean).pop() ?? '';
    if (!slug) {
      this.fail();
      return;
    }

    this.loadSub = this.api
      .getWebinarDetail(slug, this.memberId())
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
          this.recent.set(
            (res.recentArticles ?? []).filter((r) => r.url !== slug).slice(0, this.RECENT_COUNT),
          );
          this.parsed.set(parseWebinarText(a.text ?? ''));
          this.rawHtml.set(this.prepare(cleanBody(a.text ?? '')));
          this.isFav.set(!!res.isFavorite);
          this.bookmarkId.set(res.favorite?.id ?? '');
          this.loading.set(false);

          this.doc.title = this.cleanTitle(a.title) + ' – GrantsforUS';
          this.activity.viewed({
            id: String(a.id),
            title: this.cleanTitle(a.title),
            type: 'webinar',
            url: `${WEBINAR_ROUTE_DETAIL}/${encodeURIComponent(slug)}`,
          });

          if (this.isBrowser) {
            this.doc.defaultView?.scrollTo(0, 0);
            setTimeout(() => {
              this.tagHeadings();
              this.onScroll();
            });
          }
        },
        error: () => this.fail(),
      });
  }

  private fail(): void {
    this.article.set(null);
    this.loading.set(false);
  }

  // Angular innerHTML se id hata deta hai, isliye headings par id render ke baad lagate hain
  private tagHeadings(): void {
    const root = this.bodyEl()?.nativeElement.querySelector('.wd-html');
    if (!root) return;
    const ids: Record<SectionKey, string> = {
      aim: 'wd-aim',
      objectives: 'wd-objectives',
      subjects: 'wd-subjects',
      trainer: 'wd-trainer',
    };
    const done = new Set<SectionKey>();
    root.querySelectorAll('strong, b').forEach((el) => {
      const txt = (el.textContent ?? '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      const h = HEADINGS.find(([, re]) => re.test(txt));
      if (h && !done.has(h[0])) {
        el.id = ids[h[0]];
        done.add(h[0]);
      }
    });
  }

  // Fallback HTML me links naye tab me kholna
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

  // 'Webinar on topic: "Title"' => 'Title'
  cleanTitle(raw: string): string {
    const t = (raw ?? '').trim();
    const m = t.match(/^webinar\s+on(?:\s+topic)?\s*:?\s*["“](.+?)["”]\s*$/i);
    return (m ? m[1] : t).trim();
  }

  /* ---------- scroll helpers ---------- */
  // Topbar ki height + thoda gap
  private offset(): number {
    const win = this.doc.defaultView;
    const v = win
      ? parseFloat(win.getComputedStyle(this.doc.documentElement).getPropertyValue('--topbarHeight'))
      : NaN;
    return (Number.isNaN(v) ? 70 : v) + 20;
  }

  // Page ka asli scroll container (window nahi ho to andar wala element)
  private scroller(): HTMLElement | null {
    const win = this.doc.defaultView;
    if (!win) return null;
    let el = this.bodyEl()?.nativeElement.parentElement ?? null;
    while (el && el !== this.doc.body && el !== this.doc.documentElement) {
      const oy = win.getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 1) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  /* ---------- scroll: progress + TOC highlight ---------- */
  onScroll(): void {
    if (!this.isBrowser) return;
    const body = this.bodyEl()?.nativeElement;
    const win = this.doc.defaultView;
    if (!body || !win) return;

    const sc = this.scroller();
    const viewTop = sc ? sc.getBoundingClientRect().top : 0;
    const viewH = sc ? sc.clientHeight : win.innerHeight;

    const r = body.getBoundingClientRect();
    const total = r.height - viewH * 0.5;
    this.progress.set(Math.max(0, Math.min(1, (viewTop - r.top + 80) / Math.max(total, 1))) * 100);

    const items = this.toc();
    if (!items.length) return;

    const limit = viewTop + this.offset() + 40;
    let on = items[0].id;
    for (const it of items) {
      const el = this.doc.getElementById(it.id);
      if (el && el.getBoundingClientRect().top <= limit) on = it.id;
    }

    // Sabse neeche pahunch gaye to last item active
    const atBottom = sc
      ? sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4
      : win.innerHeight + win.scrollY >= this.doc.documentElement.scrollHeight - 4;
    if (atBottom) on = items[items.length - 1].id;

    this.activeId.set(on);
  }

  goToSection(id: string, event: Event): void {
    event.preventDefault();
    (event.target as HTMLElement | null)?.blur?.();
    if (!this.isBrowser) return;

    const el = this.doc.getElementById(id);
    const win = this.doc.defaultView;
    if (!el || !win) return;

    const reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth';
    const sc = this.scroller();

    if (sc) {
      const y =
        sc.scrollTop + (el.getBoundingClientRect().top - sc.getBoundingClientRect().top) - 20;
      sc.scrollTo({ top: Math.max(0, y), behavior });
    } else {
      const y = win.scrollY + el.getBoundingClientRect().top - this.offset();
      win.scrollTo({ top: Math.max(0, y), behavior });
    }

    this.activeId.set(id);
  }

  /* ---------- date / time helpers (template me) ---------- */
  // "Thursday, September 24, 2026"
  dateFull(ms: number): string {
    return new Date(ms).toLocaleDateString('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  // "11:00 AM" (UTC / GMT)
  timeOf(ms: number): string {
    const d = new Date(ms);
    const h = d.getUTCHours();
    const m = d.getUTCMinutes();
    return `${h % 12 || 12}:${m < 10 ? '0' + m : m} ${h < 12 ? 'AM' : 'PM'}`;
  }

  // Dekhne wale ke apne time zone me
  localTime(ms: number): string {
    try {
      return new Date(ms).toLocaleString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      });
    } catch {
      return '';
    }
  }

  /* ---------- actions ---------- */
  // recentArticles ka url seedha slug hota hai
  openWebinar(url: string): void {
    const slug = url.split('/').filter(Boolean).pop();
    if (slug) this.router.navigate([WEBINAR_ROUTE_DETAIL, slug]);
  }

  // Register / Watch recording button
  onRegister(): void {
    if (this.status() === 'recorded') {
      this.router.navigate([WEBINAR_ROUTE_VIDEOS]);
      return;
    }
    const url = this.registerUrl();
    if (url) {
      if (this.isBrowser) this.doc.defaultView?.open(url, '_blank', 'noopener');
    } else {
      this.notify('info', 'Registration link not found', 'Please check the webinar details.');
    }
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
            if (this.article()?.id !== a.id) return; // user dusre webinar par chala gaya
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
      this.notify('success', this.text.linkCopied);
    } catch {
      this.notify('error', this.text.copyFailed, 'Please copy the link from the address bar.');
    }
  }

  // "2026-11-20"
  private today(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
}