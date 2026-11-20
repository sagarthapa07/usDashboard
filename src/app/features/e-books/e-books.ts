import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Ebook, EbookApiItem, EbookSearchResponse } from '../../../datatype';
import {
  EB_AREA_ICONS,
  EB_DEFAULT_ICON,
  EB_PAGE_SIZE,
  EB_PAGE_TEXT,
  EB_ROUTE_DETAIL,
  MOCK_EBOOKS,
} from '../../core/mock-data'; // <-- apne mock-data.ts ka sahi path rakhna
import { Pagination } from '../../shared/pagination/pagination'; // <-- Sample Proposals me jo path hai wahi
import { Api } from '../../core/api'; // <-- api.ts ka sahi path
import { Auth } from '../../core/auth';

// Card ke liye final model: API data + static data
type EbookView = Ebook & {
  slug: string; // url ka last segment (detail route ke liye)
  url: string; // API ka poora url
  downloadLink: string; // direct PDF link
  downloadIndex: string;
  apiCategory: string;
};

// GetIssues API ka ek item (Area of Interest)
type IssueItem = { id: number | string; name: string };

@Component({
  selector: 'app-ebooks',
  standalone: true,
  imports: [DatePipe, Pagination],
  templateUrl: './e-books.html',
  styleUrl: './e-books.scss',
})
export class Ebooks implements OnInit {
  private router = inject(Router);
  private api = inject(Api);
  private auth = inject(Auth);

  @ViewChild('countEl') countEl?: ElementRef<HTMLElement>;
  @ViewChild('areaSearchEl') areaSearchEl?: ElementRef<HTMLInputElement>;

  readonly text = EB_PAGE_TEXT;

  // Cookie se (login ke time save hota hai)
  private get memberId(): string {
    return this.auth.getMemberKey();
  }
  private get platform(): string {
    return this.auth.getPlatform();
  }

  // ----- State -----
  loading = signal(true);
  ebooks = signal<EbookView[]>([]);
  totalItems = signal(0);
  query = signal('');
  selected = signal<Set<string>>(new Set()); // selected Area of Interest ke NAAM
  page = signal(1);
  pageSize = signal(EB_PAGE_SIZE);

  areaOpen = signal(false);
  areaQuery = signal('');
  moreOpen = signal(false);

  // Areas of Interest (GetIssues API se)
  issueNames = signal<string[]>([]);
  private issueByName = new Map<string, IssueItem>();

  // Pills: API ke issues (shuffled) me se pehle PILL_COUNT, baaki "More" me
  private readonly PILL_COUNT = 9;
  pillNames = signal<string[]>([]);
  get mainAreas(): string[] {
    return this.pillNames().slice(0, this.PILL_COUNT);
  }

  // User ka IP (ipify se)
  private userIp = '';

  private searchTimer: any;
  private areaTimer: any;
  private reqId = 0; // purani response naye ko overwrite na kare

  // ----- Derived data -----
  extraAreas = computed(() => {
    const main = this.mainAreas;
    return this.issueNames()
      .filter((a) => !main.includes(a))
      .sort((a, b) => a.localeCompare(b));
  });

  allAreas = computed(() => [...this.issueNames()].sort((a, b) => a.localeCompare(b)));

  visibleAreas = computed(() => {
    const q = this.areaQuery().trim().toLowerCase();
    return this.allAreas().filter((a) => a.toLowerCase().includes(q));
  });

  allVisibleChecked = computed(() => {
    const list = this.visibleAreas();
    return list.length > 0 && list.every((a) => this.selected().has(a));
  });

  areaLabel = computed(() => {
    const n = this.selected().size;
    if (!n) return this.text.areaAll;
    if (n === 1) return Array.from(this.selected())[0];
    return `${n} ${this.text.areasSelectedSuffix}`;
  });

  singleSelected = computed(() =>
    this.selected().size === 1 ? Array.from(this.selected())[0] : '',
  );
  singleInExtra = computed(() => this.extraAreas().includes(this.singleSelected()));

  // Search + area filter dono server-side hain, isliye yahan seedha list
  filtered = computed(() => this.ebooks());
  paged = computed(() => this.filtered());
  currentPage = computed(() => this.page());

  ngOnInit(): void {
    this.loadIssues();
    // IP fail bhi ho jaye to page chalna chahiye
    this.loadIp().finally(() => this.loadEbooks());
  }

  // ----- API calls -----
  private loadIp(): Promise<void> {
    return fetch('https://api.ipify.org?format=json')
      .then((r) => r.json())
      .then((d) => {
        this.userIp = d?.ip ?? '';
      })
      .catch(() => {});
  }

  // Areas of Interest (issues) load karo
  private loadIssues(): void {
    this.api.getIssues().subscribe({
      next: (res: any) => {
        const raw = this.pickArray(res);
        const names: string[] = [];
        this.issueByName.clear();

        raw.forEach((i: any) => {
          const name = String(
            typeof i === 'string'
              ? i
              : (i?.name ?? i?.issueName ?? i?.title ?? i?.issue ?? i?.text ?? i?.label ?? ''),
          ).trim();
          const id = typeof i === 'string' ? i : (i?.id ?? i?.issueId ?? i?.issueID ?? i?.value);
          if (!name || this.issueByName.has(name)) return;
          this.issueByName.set(name, { id, name });
          names.push(name);
        });

        this.issueNames.set(names);
        this.pillNames.set(this.shuffle(names)); // pills ke liye mix order
      },
      error: (err) => console.error('GetIssues failed:', err),
    });
  }

  // Response me jo bhi pehla array mile wo utha lo
  private pickArray(res: any): any[] {
    if (Array.isArray(res)) return res;
    if (!res || typeof res !== 'object') return [];
    for (const v of Object.values(res)) {
      if (Array.isArray(v)) return v;
      if (v && typeof v === 'object') {
        const inner = this.pickArray(v);
        if (inner.length) return inner;
      }
    }
    return [];
  }

  // Array ko random mix karo (original ko nahi chhedta)
  private shuffle<T>(list: T[]): T[] {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Page load / search / pagination / area change: sab yahi se
  private loadEbooks(): void {
    const id = ++this.reqId;
    this.loading.set(true);

    this.api.getEbooks(this.searchPayload()).subscribe({
      next: (res) => {
        if (id !== this.reqId) return; // purani request ka response ignore
        this.applySearch(res);
        this.loading.set(false);
      },
      error: () => {
        if (id !== this.reqId) return;
        this.ebooks.set([]);
        this.totalItems.set(0);
        this.loading.set(false);
      },
    });
  }

  // Selected area naam -> [{ id, name }]
  private selectedIssues(): IssueItem[] {
    return Array.from(this.selected())
      .map((name) => this.issueByName.get(name))
      .filter((i): i is IssueItem => !!i && i.id !== undefined && i.id !== null);
  }

  private searchPayload() {
    return {
      pageIndex: this.page(),
      pageSize: this.pageSize(),
      userIp: this.userIp,
      memberId: this.memberId,
      platform: this.platform,
      viewType: 'LOCAL',
      categories: this.selectedIssues(), // <-- [{ id, name }]
      searchText: this.query().trim(),
    };
  }

  private applySearch(res: EbookSearchResponse | null): void {
    const list = (res?.eBooks ?? []).map((item) => this.toView(item));
    this.ebooks.set(list);
    // pageCount ko total pages maana hai. Agar ye total records hai to: this.totalItems.set(res.pageCount)
    this.totalItems.set((res?.pageCount ?? 0) * this.pageSize());
  }

  // ----- API item + static data merge -----
  private toView(item: EbookApiItem): EbookView {
    const slug = (item.url ?? '').split('/').filter(Boolean).pop() ?? '';
    const base = MOCK_EBOOKS[this.hash(slug) % MOCK_EBOOKS.length];

    return {
      ...base, // static: area, subArea, fileSize, pages, updatedOn, colorFrom, colorTo ...
      id: slug, // API me id nahi aata, slug hi id
      slug,
      url: item.url,
      title: (item.title ?? '').replace(/\s+/g, ' ').trim() || base.title,
      coverImg: item.image || base.coverImg, // API image pehle, nahi to static
      downloadLink: item.downloadLink,
      downloadIndex: item.downloadIndex,
      apiCategory: item.category,
    } as EbookView;
  }

  private hash(s: string): number {
    return Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  }

  // ----- Search -----
  onSearch(value: string): void {
    this.query.set(value);
    this.page.set(1);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadEbooks(), 400);
  }

  // ----- Area (Area of Interest) filter -----
  // Checkbox baar-baar click ho to har click par API na chale, isliye halka debounce
  private applyAreaFilter(): void {
    this.page.set(1);
    clearTimeout(this.areaTimer);
    this.areaTimer = setTimeout(() => this.loadEbooks(), 300);
  }

  toggleAreaMenu(e: Event): void {
    e.stopPropagation();
    const open = !this.areaOpen();
    this.areaOpen.set(open);
    this.moreOpen.set(false);
    if (open) setTimeout(() => this.areaSearchEl?.nativeElement.focus({ preventScroll: true }));
  }

  toggleArea(area: string, checked: boolean): void {
    const next = new Set(this.selected());
    if (checked) next.add(area);
    else next.delete(area);
    this.selected.set(next);
    this.applyAreaFilter();
  }

  toggleAllVisible(checked: boolean): void {
    const next = new Set(this.selected());
    this.visibleAreas().forEach((a) => (checked ? next.add(a) : next.delete(a)));
    this.selected.set(next);
    this.applyAreaFilter();
  }

  pickPill(area: string): void {
    this.selected.set(area ? new Set([area]) : new Set());
    this.moreOpen.set(false);
    this.applyAreaFilter();
  }

  toggleMore(e: Event): void {
    e.stopPropagation();
    this.moreOpen.set(!this.moreOpen());
    this.areaOpen.set(false);
  }

  resetFilters(): void {
    const hadFilter = !!this.query().trim() || this.selected().size > 0;
    this.query.set('');
    this.selected.set(new Set());
    this.page.set(1);
    if (hadFilter) this.loadEbooks();
  }

  @HostListener('document:click')
  closeMenus(): void {
    this.areaOpen.set(false);
    this.moreOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenus();
  }

  // ----- Pagination (app-pagination se) -----
  onPageChange(n: number): void {
    this.page.set(n);
    this.loadEbooks();
    this.countEl?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.loadEbooks();
  }

  // ----- Card helpers -----
  iconFor(area: string): string {
    return EB_AREA_ICONS[area] ?? EB_DEFAULT_ICON;
  }

  // ----- Actions -----
  viewEbook(b: EbookView): void {
    this.router.navigate([EB_ROUTE_DETAIL, b.slug]);
  }

  // Click karte hi ebook download (naya tab/Dropbox page nahi khulta)
  downloadEbook(b: EbookView): void {
    if (!b.downloadLink) return;

    // Chhupa iframe: Dropbox ka dl=1 link seedha file download karwata hai
    const frame = document.createElement('iframe');
    frame.style.display = 'none';
    frame.src = b.downloadLink;
    document.body.appendChild(frame);

    // Download shuru hone ke baad iframe hata do
    setTimeout(() => frame.remove(), 60000);

    // TODO: download count track karne ki API ho (downloadIndex ke saath) to yahan call karna
  }
}
