import { Component, EventEmitter, Input, Output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { BrandInfo, HelpButtonInfo, MenuEntry, Panel } from '../../../datatype';
import {
  MENU_ROUTES,
  MOCK_BRAND,
  MOCK_HELP_BUTTON,
  MOCK_MAIN_MENU,
  MOCK_PANELS,
  ROUTE_PARENTS,
} from '../../core/mock-data';

@Component({
  selector: 'app-leftbar',
  standalone: true,
  imports: [],
  templateUrl: './leftbar.html',
  styleUrl: './leftbar.scss',
})
export class Leftbar {
  @Input() isCollapsed = false;
  @Input() isOpen = false;
  @Output() closeMenu = new EventEmitter<void>();

  brand: BrandInfo = MOCK_BRAND;
  helpButton: HelpButtonInfo = MOCK_HELP_BUTTON;
  mainMenu: MenuEntry[] = MOCK_MAIN_MENU;
  panels: Panel[] = MOCK_PANELS;

  // Visible, but not clickable in the sidebar:
  // fav = My Favorites, arch = My Archives, dl = Download History.
  // dl is shared with "Your Download List" in the Resources sub-panel.
  private readonly disabledLinkKeys = new Set<string>(['fav', 'arch', 'dl']);

  // Resources is a drill-down menu, not a normal navigation link.
  private readonly disabledPanelIds = new Set<string>(['resources']);

  isDisabledLink(key: string): boolean {
    return this.disabledLinkKeys.has(key);
  }

  isDisabledPanel(panelId: string): boolean {
    return this.disabledPanelIds.has(panelId);
  }

  activeKey = 'dash';
  panelStack: string[] = ['root'];
  openGroup = '';

  constructor(private router: Router) {
    this.syncFromUrl(this.router.url);
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => this.syncFromUrl(e.urlAfterRedirects));
  }

  get currentPanel(): string {
    return this.panelStack[this.panelStack.length - 1];
  }

  isPrev(name: string): boolean {
    return name !== this.currentPanel && this.panelStack.includes(name);
  }

  goTo(name: string): void {
    if (this.isDisabledPanel(name)) return;
    if (this.currentPanel === name) return;
    this.panelStack.push(name);
    this.openGroup = '';
  }

  goBack(): void {
    if (this.panelStack.length > 1) {
      this.panelStack.pop();
      this.openGroup = '';
    }
  }

  toggleGroup(name: string): void {
    this.openGroup = this.openGroup === name ? '' : name;
  }

  onClose(): void {
    this.closeMenu.emit();
  }

  onLink(event: Event, key: string): void {
    event.preventDefault();
    if (this.isDisabledLink(key)) return;
    this.go(key);
  }

  setActive(key: string): void {
    this.go(key);
  }

  private go(key: string): void {
    // A safeguard even if something else calls the method directly.
    if (this.isDisabledLink(key)) return;

    const path = MENU_ROUTES[key];
    if (path) {
      this.activeKey = key;
      void this.router.navigateByUrl(path);
    }
  }

  private resolvePath(path: string): string {
    for (const [child, parent] of Object.entries(ROUTE_PARENTS)) {
      if (path === child || path.startsWith(child + '/')) return parent;
    }
    return path;
  }

  private syncFromUrl(url: string): void {
    const rawPath = url.split('?')[0].split('#')[0];
    const path = this.resolvePath(rawPath);
    const keys = Object.keys(MENU_ROUTES).filter((k) => MENU_ROUTES[k] === path);

    for (const key of keys) {
      for (const p of this.panels) {
        const group = p.groups.find((g) => g.links.some((l) => l.key === key));
        if (group) {
          this.activeKey = key;
          this.panelStack = ['root', p.id];
          this.openGroup = group.id;
          return;
        }
        if (p.links.some((l) => l.key === key)) {
          this.activeKey = key;
          this.panelStack = ['root', p.id];
          return;
        }
      }

      if (this.mainMenu.some((m) => m.type === 'link' && m.key === key)) {
        this.activeKey = key;
        this.panelStack = ['root'];
        this.openGroup = '';
        return;
      }
    }
  }
}