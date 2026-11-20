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
import { catchError, forkJoin, of } from 'rxjs';
import {
  MemberDownloadsResponse,
  SampleProposal,
  SampleProposalApiItem,
  SampleProposalSearchResponse,
  SampleProposalTagColor,
} from '../../../datatype';
import {
  MOCK_SAMPLE_PROPOSALS,
  SP_AREA_ICONS,
  SP_DEFAULT_ICON,
  SP_PAGE_SIZE,
  SP_PAGE_TEXT,
  SP_ROUTE_DETAIL,
  SP_TAG_COLORS,
} from '../../core/mock-data'; // <-- apne mock-data.ts ka sahi path rakhna
import { Pagination } from '../../shared/pagination/pagination'; // <-- sahi path/class naam rakhna
import { Api } from '../../core/api'; // <-- api.ts ka sahi path rakhna
import { Auth } from '../../core/auth';
import { NotiPopupService } from '../../core/notipopup'; // <-- notification service

// TODO: apne download-list page ka route yahan daalo
const SP_ROUTE_DOWNLOAD_LIST = '/download-list';

// Download list me add hone par jo notification dikhta hai
const SP_ADDED_NOTI_TITLE = 'Success';
const SP_ADDED_NOTI_MSG =
  "Sample Proposal added to download list, if you don't want to download this proposal you can remove it from here before downloading.";

// Card ke liye final model: API data + static data
type ProposalView = SampleProposal & {
  slug: string; // url ka last segment (detail route ke liye)
  url: string; // API ka poora url
  donorAgency: string;
  isDownload: number;
};

// GetIssues API ka ek item (Area of Interest)
type IssueItem = { id: number | string; name: string };

@Component({
  selector: 'app-sample-proposals',
  standalone: true,
  imports: [DatePipe, Pagination],
  templateUrl: './sample-proposal.html',
  styleUrl: './sample-proposal.scss',
})
export class SampleProposals implements OnInit {
  private router = inject(Router);
  private api = inject(Api);
  private auth = inject(Auth);
  private noti = inject(NotiPopupService);

  @ViewChild('countEl') countEl?: ElementRef<HTMLElement>;
  @ViewChild('areaSearchEl') areaSearchEl?: ElementRef<HTMLInputElement>;

  readonly text = SP_PAGE_TEXT;

  // Cookie se (login ke time save hota hai)
  private get memberId(): string {
    return this.auth.getMemberKey();
  }
  private get planId(): string {
    return this.auth.getPlanId();
  }
  private get platform(): string {
    return this.auth.getPlatform();
  }

  // Ye static hi rahega
  private readonly proposalId = 'HUpCQNVKrkAmZOJpTlIVuw||';

  // ----- State -----
  loading = signal(true);
  proposals = signal<ProposalView[]>([]);
  totalItems = signal(0);
  query = signal('');
  selected = signal<Set<string>>(new Set()); // selected Area of Interest ke NAAM
  page = signal(1);
  pageSize = signal(SP_PAGE_SIZE);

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

  // User ne is session me jo list me add kiye
  inDownloadList = signal<Set<number | string>>(new Set());
  // GetMemberDownloads se aaye titles/urls (normalized)
  downloadedTitles = signal<Set<string>>(new Set());
  downloadedUrls = signal<Set<string>>(new Set());

  private searchTimer: any;
  private areaTimer: any;
  private reqId = 0; // purani response naye ko overwrite na kare

  // ----- Derived data -----
  // Pills ke "More" menu me wo areas jo pills me nahi hain
  extraAreas = computed(() => {
    const main = this.mainAreas;
    return this.issueNames()
      .filter((a) => !main.includes(a))
      .sort((a, b) => a.localeCompare(b));
  });

  // Dropdown ki poori list = GetIssues API ka data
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

  // Area filter server-side hai (payload ke issues me jata hai), isliye yahan seedha list
  filtered = computed(() => this.proposals());

  paged = computed(() => this.filtered());

  currentPage = computed(() => this.page());

  ngOnInit(): void {
    this.loadIssues();
    // IP fail bhi ho jaye to page chalna chahiye
    this.loadIp().finally(() => this.loadInitial());
  }

  // ----- API calls -----

  // ipify se user ka IP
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

  // Response me jo bhi pehla array mile (direct, ya kisi key ke andar) wo utha lo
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

  // Page khulte hi DONO APIs ek saath. Dono aane ke baad hi cards dikhte hain.
  private loadInitial(): void {
    const id = ++this.reqId;
    this.loading.set(true);

    forkJoin({
      search: this.api.getSampleProposals(this.searchPayload()),
      downloads: this.api
        .getMemberDownloads({
          memberId: this.memberId,
          platform: this.platform,
          planId: this.planId,
          proposalId: this.proposalId,
        })
        // downloads fail ho to bhi proposals dikhne chahiye
        .pipe(catchError(() => of(null as MemberDownloadsResponse | null))),
    }).subscribe({
      next: ({ search, downloads }) => {
        if (id !== this.reqId) return;
        this.applyDownloads(downloads); // pehle downloads set karo
        this.applySearch(search); // phir cards
        this.loading.set(false);
      },
      error: () => {
        if (id !== this.reqId) return;
        this.proposals.set([]);
        this.totalItems.set(0);
        this.loading.set(false);
      },
    });
  }

  // Search / pagination / area change par sirf ProposalSearch dubara (downloads list already memory me hai)
  private loadProposals(): void {
    const id = ++this.reqId;
    this.loading.set(true);

    this.api.getSampleProposals(this.searchPayload()).subscribe({
      next: (res) => {
        if (id !== this.reqId) return; // purani request ka response ignore
        this.applySearch(res);
        this.loading.set(false);
      },
      error: () => {
        if (id !== this.reqId) return;
        this.proposals.set([]);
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
      issues: this.selectedIssues(), // <-- [{ id, name }]
      searchText: this.query().trim(),
    };
  }

  private applySearch(res: SampleProposalSearchResponse | null): void {
    const list = (res?.sampleProposals ?? []).map((item) => this.toView(item));
    this.proposals.set(list);
    // pageCount ko total pages maana hai. Agar ye total records hai to: this.totalItems.set(res.pageCount)
    this.totalItems.set((res?.pageCount ?? 0) * this.pageSize());
  }

  private applyDownloads(res: MemberDownloadsResponse | null): void {
    const titles = new Set<string>();
    const urls = new Set<string>();
    (res?.memberDownloads ?? []).forEach((d) => {
      const t = this.normTitle(d.title);
      if (t) titles.add(t);
      if (d.url) urls.add(this.normUrl(d.url));
    });
    this.downloadedTitles.set(titles);
    this.downloadedUrls.set(urls);
  }

  // ----- API item + static data merge -----
  private toView(item: SampleProposalApiItem): ProposalView {
    const slug = (item.url ?? '').split('/').filter(Boolean).pop() ?? '';
    const base = MOCK_SAMPLE_PROPOSALS[this.hash(slug) % MOCK_SAMPLE_PROPOSALS.length];

    return {
      ...base, // static: area, subArea, fileSize, pages, updatedOn, colorFrom, colorTo ...
      id: slug, // API me id nahi aata, slug hi id
      slug,
      url: item.url,
      title: (item.title ?? '').replace(/\s+/g, ' ').trim() || base.title,
      coverImg: item.image || base.coverImg, // API image pehle, nahi to static
      donorAgency: item.donorAgency,
      isDownload: item.isDownload,
    } as ProposalView;
  }

  private hash(s: string): number {
    return Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  }

  private normUrl(u: string): string {
    return (u ?? '').trim().toLowerCase().replace(/^\/+/, '');
  }

  // Title match: lowercase, symbols/quotes hata do, "sample proposal on" prefix hata do
  private normTitle(t: string): string {
    return (t ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/^\s*sample proposal on\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Pehle se downloaded? (title match YA url match YA search API ka isDownload)
  isDownloaded(p: ProposalView): boolean {
    if (p.isDownload === 1) return true;
    if (this.downloadedUrls().has(this.normUrl(p.url))) return true;
    return this.downloadedTitles().has(this.normTitle(p.title));
  }

  // Button "In Download List" dikhaye: pehle se downloaded ya abhi add kiya
  isMarked(p: ProposalView): boolean {
    return this.isDownloaded(p) || this.inDownloadList().has(p.id);
  }

  // ----- Search -----
  onSearch(value: string): void {
    this.query.set(value);
    this.page.set(1);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadProposals(), 400);
  }

  // ----- Area (Area of Interest) filter -----
  // Checkbox baar-baar click ho to har click par API na chale, isliye halka debounce
  private applyAreaFilter(): void {
    this.page.set(1);
    clearTimeout(this.areaTimer);
    this.areaTimer = setTimeout(() => this.loadProposals(), 300);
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
    if (hadFilter) this.loadProposals();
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
    this.loadProposals();
    this.countEl?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.loadProposals();
  }

  // ----- Card helpers -----
  iconFor(area: string): string {
    return SP_AREA_ICONS[area] ?? SP_DEFAULT_ICON;
  }

  tagColor(area: string): SampleProposalTagColor {
    const sum = Array.from(area).reduce((a, c) => a + c.charCodeAt(0), 0);
    return SP_TAG_COLORS[sum % SP_TAG_COLORS.length];
  }

  // ----- Actions -----
  viewProposal(p: ProposalView): void {
    this.router.navigate([SP_ROUTE_DETAIL, p.slug]);
  }

  // "Download PDF" / "In Download List" button par click
  onDownloadBtn(p: ProposalView): void {
    // Pehle se list me hai (API se aaya ya abhi add kiya) -> Download List page par jao
    if (this.isMarked(p)) {
      this.router.navigate([SP_ROUTE_DOWNLOAD_LIST]);
      return;
    }

    // Pehli baar click: list me add karo + notification dikhao
    const next = new Set(this.inDownloadList());
    next.add(p.id);
    this.inDownloadList.set(next);

    this.noti.success(SP_ADDED_NOTI_TITLE, SP_ADDED_NOTI_MSG);
    // TODO: download-list add ki API ban jaye to yahan call karna
  }

  openTutorial(e: Event): void {
    e.preventDefault();
    if (!this.text.tutorialUrl) return;
    window.open(this.text.tutorialUrl, '_blank', 'noopener');
  }
}