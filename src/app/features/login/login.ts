import { ChangeDetectorRef, Component, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../../core/auth';
import { Api } from '../../core/api';
import { NotiPopupService } from '../../core/notipopup';
import { AuthTopbar } from '../../shared/auth-topbar/auth-topbar';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-login',
  imports: [FormsModule, AuthTopbar],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  // public/images/ wali file. Spaces ki jagah %20 hi rehne dena.
  bgUrl = '/images/Blue%20Wave%20Background.png';

  email = '';
  password = '';
  showPw = false;
  loading = false;
  error = '';

  // Forgot password popup
  fpOpen = false;
  fpEmail = '';
  fpLoading = false;
  fpError = '';

  constructor(
    private auth: Auth,
    private api: Api,
    private noti: NotiPopupService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {
    // Pehle se login hai to seedha andar
    if (this.auth.isLoggedIn()) this.router.navigate(['/dashboard']);
  }

  /* ---------- Sign in ---------- */

  async onSubmit(): Promise<void> {
    const email = this.email.trim();

    if (!email || !this.password) {
      this.error = 'Please enter both email and password.';
      return;
    }
    if (!EMAIL_RE.test(email)) {
      this.error = 'Please enter a valid email address.';
      return;
    }

    this.loading = true;
    this.error = '';

    try {
      await this.auth.login(email, this.password);

      // returnUrl sirf app ke andar ka ho ("/" se shuru, "//" se nahi)
      const back = this.route.snapshot.queryParamMap.get('returnUrl');
      const safe = back && back.startsWith('/') && !back.startsWith('//') ? back : '/dashboard';

      const ok = await this.router.navigateByUrl(safe);
      if (!ok) this.loading = false;
    } catch (err: any) {
      this.error = err?.message || 'Unable to sign in. Please try again.';
      this.loading = false;
    } finally {
      this.cdr.markForCheck();
    }
  }

  /* ---------- Forgot password ---------- */

  openForgot(): void {
    this.fpOpen = true;
    this.fpEmail = this.email.trim(); // login me email likha ho to wahi bhar do
    this.fpError = '';
    this.fpLoading = false;
    this.error = '';
  }

  closeForgot(): void {
    this.fpOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.fpOpen && !this.fpLoading) this.closeForgot();
  }

  async sendReset(): Promise<void> {
    if (this.fpLoading) return;

    const email = this.fpEmail.trim();

    if (!email) {
      this.fpError = 'Please enter your email address.';
      return;
    }
    if (!EMAIL_RE.test(email)) {
      this.fpError = 'Please enter a valid email address.';
      return;
    }

    this.fpLoading = true;
    this.fpError = '';

    try {
      // POST ${accountsUrl}/ForgotPassword  { Email }  ->  { status, message }
      const res = await firstValueFrom(this.api.generateResetToken(email));

      if (res?.status !== 1) {
        throw new Error(res?.message || 'Unable to send the reset link. Please try again.');
      }

      // Popup band + notification dikhao (server ka message hi use hota hai)
      this.closeForgot();
      this.noti.success(
        'Email sent',
        res.message || `We have sent a password reset link to ${email}.`,
      );
    } catch (err: any) {
      // HTTP error me server ka message err.error.message me hota hai
      this.fpError =
        err?.error?.message ||
        (err?.status === 0
          ? 'Unable to reach the server. Please check your internet connection.'
          : '') ||
        err?.message ||
        'Unable to send the reset link. Please try again.';
    } finally {
      this.fpLoading = false;
      this.cdr.markForCheck();
    }
  }
}