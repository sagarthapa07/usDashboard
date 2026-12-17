import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Topbar } from '../../layout/topbar/topbar';
import { Leftbar } from '../../layout/leftbar/leftbar';
import { Footer } from '../footer/footer';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-header',
  imports: [RouterOutlet, Topbar, Leftbar, Footer],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  isSidebarCollapsed = false;
  isMobileMenuOpen = false;

  constructor(private auth: Auth) {}

  toggleSidebar(): void {
    if (typeof window !== 'undefined' && window.innerWidth > 1000) {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
    } else {
      this.isMobileMenuOpen = !this.isMobileMenuOpen;
    }
  }

  /* Mobile: X button ya backdrop click par sidebar band */
  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }

  onLogout(): void {
    this.auth.logout('Logout button (header)');
  }
}