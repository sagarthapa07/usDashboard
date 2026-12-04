import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../core/auth';
import {
  PUBLIC_DASHBOARD_LABEL,
  PUBLIC_NAV,
  PUBLIC_SIGNIN_LABEL,
} from '../../core/mock-data';

@Component({
  selector: 'app-auth-topbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './auth-topbar.html',
  styleUrl: './auth-topbar.scss',
})
export class AuthTopbar {
  links = PUBLIC_NAV;

  constructor(
    private auth: Auth,
    private router: Router,
  ) {}

  get loggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  // Login page par "Sign in" button dobara dikhane ki zarurat nahi
  get onLogin(): boolean {
    return this.router.url.startsWith('/login');
  }

  get btnLabel(): string {
    return this.loggedIn ? PUBLIC_DASHBOARD_LABEL : PUBLIC_SIGNIN_LABEL;
  }

  get btnLink(): string {
    return this.loggedIn ? '/dashboard' : '/login';
  }
}