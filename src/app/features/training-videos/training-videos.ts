import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  TrainingVideoCategory,
  VideoApiItem,
  VideoDetailResponse,
  VideoSearchResponse,
} from '../../../datatype';
import { TV_CATEGORIES, TV_PAGE_SIZE, TV_PAGE_TEXT } from '../../core/mock-data';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { NotiPopupService } from '../../core/notipopup';
import { Buttons } from '../../shared/buttons/buttons';
import { Pagination } from '../../shared/pagination/pagination';
import { VideoPlayer } from '../video-player/video-player';

const FALLBACK_COLORS = { from: '#1d4f91', to: '#3b82c4' };

// Attachment ka path relative aata hai, uske aage ye base lagta hai
const CDN_BASE = 'https://s3.amazonaws.com/cdn.ffnpremium/';

type IssueItem = { id: number | string; name: string };

// Static Areas of Interest (API se nahi aate).
// TODO: har area ki real id yahan daalo (payload ke issues me { id, name } jaata hai)
const TV_AREAS: IssueItem[] = [
  { id: '', name: 'NGO Management' },
  { id: '', name: 'Fundraising Planning and Strategies' },
  { id: '', name: 'Proposal Writing' },
  { id: '', name: 'Monitoring and Evaluation' },
  { id: '', name: 'Digital Fundraising' },
  { id: '', name: 'Grant Management' },
];

// Card ke liye final model
type VideoView = {
  id: string; // slug
  slug: string; // url ka last segment (GetVideo ke liye)
  url: string;
  title: string;
  image: string;
  author: string;
  category: string;
  series: string;
  videoPlatform: string;
};

@Component({
  selector: 'app-training-videos',
  standalone: true,
  imports: [VideoPlayer, Buttons, Pagination],
  templateUrl: './training-videos.html',
  styleUrl: './training-videos.scss',
})
export class TrainingVideos implements OnInit, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly noti = inject(NotiPopupService);

  readonly text = TV_PAGE_TEXT;
  readonly areaOptions = TV_AREAS;

  // Cookie se (login ke time save hota hai)
  private get memberId(): string {
    return this.auth.getMemberKey();
  }
  private get platform(): string {
    return this.auth.getPlatform();
  }

  private readonly catColors = new Map<string, TrainingVideoCategory>(
    TV_CATEGORIES.map((c): [string, TrainingVideoCategory] => [c.name, c]),
  );

  /* ---------- list state ---------- */
  readonly loading = signal(true);
  readonly videos = signal<VideoView[]>([]);
  readonly total = signal(0);
  readonly query = signal('');
  readonly selectedArea = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(TV_PAGE_SIZE);
  readonly currentPage = computed(() => this.page());

  /* ---------- popup state ---------- */
  readonly active = signal<VideoView | null>(null);
  readonly detail = signal<VideoDetailResponse | null>(null);
  readonly detailLoading = signal(false);
  readonly isFavorite = signal(false);
  readonly favId = signal<string | null>(null);
  readonly favBusy = signal(false);

  private userIp = '';
  private reqId = 0; // purani list response naye ko overwrite na kare
  private detailReq = 0; // purani detail response naye ko overwrite na kare

  /* ---------- derived (popup) ---------- */
  readonly description = computed(() => this.detail()?.video?.description ?? '');
  readonly trainer = computed(() => this.detail()?.author ?? null);

  // YouTube / Vimeo ho to iframe
  readonly embedUrl = computed<SafeResourceUrl | null>(() => {
    const v = this.detail()?.video;
    const raw = (v?.url ?? '').trim();
    if (!raw) return null;

    const platform = (v?.videoPlatform ?? '').toLowerCase();
    let url = '';

    if (platform === 'youtube') {
      const m = raw.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
      url = `https://www.youtube.com/embed/${m ? m[1] : raw}?autoplay=1&rel=0`;
    } else if (platform === 'vimeo') {
      const m = raw.match(/(\d+)/);
      if (m) url = `https://player.vimeo.com/video/${m[1]}?autoplay=1`;
    }
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  // Direct video file (.mp4 etc.) ho to apna player
  readonly directUrl = computed(() => {
    const raw = (this.detail()?.video?.url ?? '').trim();
    return /^https?:\/\//i.test(raw) && !this.embedUrl() ? raw : '';
  });

  readonly attachmentList = computed(() =>
    (this.detail()?.attachments ?? [])
      .filter((a) => !!a?.attachmentFile)
      .map((a) => {
        const cap = (a.caption ?? '').trim();
        const file = a.attachmentFile;
        return {
          name: cap.length > 1 ? cap : a.attachmentType || 'Attachment',
          url: /^https?:\/\//i.test(file) ? file : CDN_BASE + file.replace(/^\/+/, ''),
        };
      }),
  );

  /* ---------- hero title: aakhri word accent colour me ---------- */
  get titleStart(): string {
    return this.text.title.split(' ').slice(0, -1).join(' ');
  }
  get titleAccent(): string {
    return this.text.title.split(' ').slice(-1)[0];
  }

  ngOnInit(): void {
    // IP fail bhi ho jaye to page chalna chahiye
    this.loadIp().finally(() => this.loadVideos());
  }

  /* ---------- API: list ---------- */
  private loadIp(): Promise<void> {
    return fetch('https://api.ipify.org?format=json')
      .then((r) => r.json())
      .then((d) => {
        this.userIp = d?.ip ?? '';
      })
      .catch(() => {});
  }

  private loadVideos(): void {
    const id = ++this.reqId;
    this.loading.set(true);

    this.api.getVideos(this.searchPayload()).subscribe({
      next: (res) => {
        if (id !== this.reqId) return;
        this.applySearch(res);
        this.loading.set(false);
      },
      error: () => {
        if (id !== this.reqId) return;
        this.videos.set([]);
        this.total.set(0);
        this.loading.set(false);
      },
    });
  }

  private selectedIssues(): IssueItem[] {
    const a = this.areaOptions.find((x) => x.name === this.selectedArea());
    return a ? [{ id: a.id, name: a.name }] : [];
  }

  private searchPayload() {
    return {
      pageIndex: this.page(),
      pageSize: this.pageSize(),
      userIp: this.userIp,
      memberId: this.memberId,
      platform: this.platform,
      viewType: 'LOCAL',
      series: '',
      issues: this.selectedIssues(),
      countries: [],
      searchText: this.query().trim(),
    };
  }

  private applySearch(res: VideoSearchResponse | null): void {
    this.videos.set((res?.videos ?? []).map((item) => this.toView(item)));
    // pageCount ko total pages maana hai. Agar ye total records hai to: this.total.set(res.pageCount)
    this.total.set((res?.pageCount ?? 0) * this.pageSize());
  }

  private toView(item: VideoApiItem): VideoView {
    const slug = (item.url ?? '').split('/').filter(Boolean).pop() ?? '';
    return {
      id: slug,
      slug,
      url: item.url,
      title: (item.title ?? '').replace(/\s+/g, ' ').trim(),
      image: item.image ?? '',
      author: item.author ?? '',
      category: item.category ?? '',
      series: item.series ?? '',
      videoPlatform: item.videoPlatform ?? '',
    };
  }

  /* ---------- helpers for template ---------- */
  colors(v: VideoView): { from: string; to: string } {
    const c = this.catColors.get(v.category);
    return c ? { from: c.colorFrom, to: c.colorTo } : FALLBACK_COLORS;
  }

  initials(name: string): string {
    const words = (name ?? '')
      .replace(/^(Dr|MSc\.?|Prof\.?)\s+/i, '')
      .split(/\s+/)
      .filter(Boolean);
    const first = words[0]?.[0] ?? '';
    const last = words.length > 1 ? words[words.length - 1][0] : '';
    return (first + last).toUpperCase();
  }

  /* ---------- filter actions ---------- */
  onArea(value: string): void {
    this.selectedArea.set(value);
    this.page.set(1);
    this.loadVideos();
  }

  onQuery(value: string): void {
    this.query.set(value);
  }

  onSearch(): void {
    this.page.set(1);
    this.loadVideos();
  }

  reset(): void {
    this.selectedArea.set('');
    this.query.set('');
    this.page.set(1);
    this.loadVideos();
  }

  // shared <app-pagination> se aate hain
  goTo(p: number): void {
    this.page.set(p);
    this.loadVideos();
    this.host.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onPageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.loadVideos();
  }

  /* ---------- popup + detail API ---------- */
  open(v: VideoView): void {
    this.active.set(v);
    this.detail.set(null);
    this.isFavorite.set(false);
    this.favId.set(null);
    this.detailLoading.set(true);
    this.doc.body.style.overflow = 'hidden';

    const id = ++this.detailReq;
    this.api.getVideoDetail(v.slug, this.memberId).subscribe({
      next: (res) => {
        if (id !== this.detailReq) return;
        this.detail.set(res);
        this.isFavorite.set(!!res?.isFavorite);
        this.favId.set(res?.favorite?.id ?? null);
        this.detailLoading.set(false);
      },
      error: () => {
        if (id !== this.detailReq) return;
        this.detailLoading.set(false);
        this.noti.error('Error', 'Could not load this video. Please try again.');
      },
    });
  }

  close(): void {
    this.detailReq++; // chal rahi detail request ka response ignore
    this.active.set(null);
    this.detail.set(null);
    this.doc.body.style.overflow = '';
  }

  onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.close();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.active()) this.close();
  }

  ngOnDestroy(): void {
    this.doc.body.style.overflow = '';
  }

  /* ---------- favorites (Add / Remove bookmark API) ---------- */
  toggleFav(): void {
    const d = this.detail();
    if (!d?.video?.id || this.favBusy()) return;
    this.favBusy.set(true);

    if (this.isFavorite()) {
      const bookmarkId = this.favId();
      if (!bookmarkId) {
        this.favBusy.set(false);
        return;
      }

      this.api.removeResourceBookmark({ id: bookmarkId }).subscribe({
        next: (res) => {
          this.favBusy.set(false);
          if (res?.status === 1) {
            this.isFavorite.set(false);
            this.favId.set(null);
            this.noti.success('Success', res.message || 'Removed successfully');
          } else {
            this.noti.error('Error', res?.message || 'Could not remove. Please try again.');
          }
        },
        error: () => {
          this.favBusy.set(false);
          this.noti.error('Error', 'Could not remove. Please try again.');
        },
      });
      return;
    }

    this.api
      .addResourceBookmark({
        memberId: this.memberId,
        recordId: d.video.id,
        recordType: 'Training Video',
        timestamp: this.today(),
      })
      .subscribe({
        next: (res) => {
          this.favBusy.set(false);
          if (res?.favorite && res.bookmark?.id) {
            this.isFavorite.set(true);
            this.favId.set(res.bookmark.id);
            this.noti.success('Success', res.message);
          } else {
            this.noti.error('Error', res?.message || 'Could not add. Please try again.');
          }
        },
        error: () => {
          this.favBusy.set(false);
          this.noti.error('Error', 'Could not add. Please try again.');
        },
      });
  }

  // aaj ki date, "2026-11-19" format me
  private today(): string {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }
}