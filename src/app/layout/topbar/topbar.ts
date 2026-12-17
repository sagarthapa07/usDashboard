import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { NgFor, NgIf, isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { TopbarMenuLink, TopbarUser } from '../../../datatype';
import { Auth } from '../../core/auth';

import {
  MOCK_NOTIFICATION_COUNT,
  MOCK_PAGE_CRUMBS,
  MOCK_PAGE_NAME,
  MOCK_USER,
  MOCK_USER_MENU_LINKS,
  TOPBAR_HOME_PATH,
  getGrantDetail,
} from '../../core/mock-data';

// Breadcrumb ka ek tukda. path hai to click karne par wahan jayega
interface Crumb {
  label: string;
  path?: string;
}

// Beech ke crumbs ka link (jis label ka page nahi hota, usko yahan se ek page de diya)
const CRUMB_LINKS: Record<string, string> = {
  'Find Grants': '/latest',
  'Donor Search': '/donor-search',
  'My Workspace': '/my-grants',
  Resources: '/sample-proposals',
  Alerts: '/funding-alerts',
  Account: '/update-profile',
  'Sample Proposals': '/sample-proposals',
  EBooks: '/ebooks',
  Articles: '/articles',
  Webinars: '/webinars',
  Courses: '/courses',
  'My Invoices': '/my-invoices',
};

// Support page (naye tab me khulta hai)
const HELP_URL = 'https://support.grantsforus.app/hc/en-us/requests/new';

@Component({
  selector: 'app-topbar',
  imports: [NgIf, NgFor],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar implements OnInit, OnDestroy {
  @Input() isSidebarClosed = false;
  @Input() pageName = MOCK_PAGE_NAME;
  @Input() notificationCount = MOCK_NOTIFICATION_COUNT;
  @Output() menuToggle = new EventEmitter<void>();
  @Output() signOut = new EventEmitter<void>(); // parent me kuch extra karna ho to

  // Search input (Ctrl/Cmd + K se isi par focus aata hai)
  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /* =====================================================
     DATA: naam + plan Auth se, baaki mock-data.ts se
     ===================================================== */
  user: TopbarUser = { ...MOCK_USER };
  menuLinks: TopbarMenuLink[] = MOCK_USER_MENU_LINKS;

  // Breadcrumb ke tukde (Home ke baad wale)
  crumbs: Crumb[] = [{ label: MOCK_PAGE_NAME }];

  // Abhi kaun sa page khula hai (dropdown me active link dikhane ke liye)
  currentPath = '';

  readonly helpUrl = HELP_URL;

  isUserMenuOpen = false;
  searchText = '';

  constructor(
    private elementRef: ElementRef,
    private router: Router,
    private auth: Auth,
  ) {
    // Page badalne par breadcrumb + active link badlo
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => this.setCrumbs((e as NavigationEnd).urlAfterRedirects));

    // Login / refresh / page reload par user aate hi topbar update
    this.auth.user$.pipe(takeUntilDestroyed()).subscribe((u) => {
      if (!u) return;
      this.user = {
        ...this.user,
        name: u.name,
        initials: u.initials,
        plan: u.plan || this.user.plan,
      };
    });
  }

  // Page khulte hi URL se breadcrumb set karo + shortcut listener lagao
  ngOnInit(): void {
    this.setCrumbs(this.router.url);

    // capture=true: browser ya koi aur handler se pehle hum event pakad lete hain
    if (this.isBrowser) {
      document.addEventListener('keydown', this.onShortcut, true);
    }
  }

  ngOnDestroy(): void {
    if (this.isBrowser) {
      document.removeEventListener('keydown', this.onShortcut, true);
    }
  }

  private cleanPath(url: string): string {
    return url.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  }

  /* =====================================================
     BREADCRUMB
     1) Exact URL         : /latest              -> MOCK_PAGE_CRUMBS
     2) Grant details     : /grant/:id           -> Find Grants > grant ka naam
     3) Invoice details   : /invoice/:id         -> My Workspace > My Invoices > Invoice details
     4) Baaki details     : /sample-proposal/3   -> list ke crumbs + "details"
     5) Kuch na mile      : URL ka last hissa sundar bana ke
     ===================================================== */
  private resolveLabels(path: string): string[] | null {
    // 1) Exact match
    const exact = MOCK_PAGE_CRUMBS[path];
    if (exact) return exact;

    const parts = path.split('/').filter(Boolean);
    const base = '/' + (parts[0] ?? '');

    // 2) Grant details
    if (base === '/grant' && parts.length > 1) {
      const id = decodeURIComponent(parts[1]);
      const d = getGrantDetail(id);
      return ['Find Grants', d?.shortTitle ?? 'Grant Details'];
    }

    // Donor award history: /donor-awards/ein-562618866
    if (base === '/donor-awards') return MOCK_PAGE_CRUMBS[base];

    // 3) Invoice details
    if (base === '/invoice' && parts.length > 1) {
      return ['My Workspace', 'My Invoices', 'Invoice details'];
    }

    // 4) Article / Webinar / Course / Sample proposal / Ebook details
    const baseCrumbs = MOCK_PAGE_CRUMBS[base];
    if (baseCrumbs && parts.length > 1) {
      const copy = [...baseCrumbs];
      copy[copy.length - 1] = `${copy[copy.length - 1]} details`;
      return copy;
    }

    // 5) Fallback
    const last = parts[parts.length - 1];
    if (!last) return null;
    return [
      decodeURIComponent(last)
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (m) => m.toUpperCase()),
    ];
  }

  private setCrumbs(url: string): void {
    const path = this.cleanPath(url);
    this.currentPath = path;

    // /search par URL ke ?q= se text, baaki har page par search box khali
    this.searchText = path === '/search' ? (this.router.parseUrl(url).queryParams['q'] ?? '') : '';

    const labels = this.resolveLabels(path);
    if (!labels) return;

    this.crumbs = labels.map((label, i) => ({
      label,
      // Aakhri crumb (current page) par link nahi
      path: i < labels.length - 1 ? CRUMB_LINKS[label] : undefined,
    }));
    this.pageName = labels[labels.length - 1];
  }

  /* ---------- Navigation ---------- */
  goTo(event: Event, path: string): void {
    event.preventDefault();
    this.isUserMenuOpen = false;
    this.router.navigateByUrl(path);
  }

  isActive(path: string): boolean {
    return this.currentPath === path;
  }

  get homePath(): string {
    return TOPBAR_HOME_PATH;
  }

  onBurgerClick(): void {
    this.menuToggle.emit();
  }

  /* User dropdown open/close */
  toggleUserMenu(): void {
    this.isUserMenuOpen = !this.isUserMenuOpen;
  }

  /* Logout: cookies + storage clear, token revoke, /login par redirect (sab Auth.logout me hai) */
  onSignOut(event: Event): void {
    event.preventDefault();
    this.isUserMenuOpen = false;
    this.signOut.emit();
    this.auth.logout('Logout button (topbar)');
  }

  /* Menu ke bahar click karne par dropdown band */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isUserMenuOpen = false;
    }
  }

  /* Esc key dabane par dropdown band */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isUserMenuOpen = false;
  }

  /* Windows/Linux: Ctrl + K | Mac: Cmd + K  -> search box par focus */
  private onShortcut = (event: KeyboardEvent): void => {
    const isK = event.key?.toLowerCase() === 'k' || event.code === 'KeyK';
    if (!isK || !(event.ctrlKey || event.metaKey)) return;
    if (event.altKey || event.shiftKey) return;

    event.preventDefault(); // browser ka apna Ctrl+K shortcut roko
    event.stopPropagation();
    this.isUserMenuOpen = false;

    const input = this.searchInput?.nativeElement;
    if (!input) return;
    input.focus();
    input.select(); // purana text ho to select ho jaye, type karte hi replace
  };

  /* Search box me Esc dabane par focus hata do */
  onSearchEsc(event: Event): void {
    (event.target as HTMLInputElement).blur();
  }

  /* Enter dabane par full search page kholo */
  onSearch(): void {
    const q = this.searchText.trim();
    if (!q) return;
    this.router.navigate(['/search'], { queryParams: { q } });
  }
}