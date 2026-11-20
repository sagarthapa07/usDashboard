import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  email = 'support@fundsforngos.org';
  password = 'Pass@123456';
  loading = false;
  error = '';

  constructor(
    private auth: Auth,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {
    // Pehle se login hai to seedha andar
    if (this.auth.isLoggedIn()) this.router.navigate(['/dashboard']);
  }

  async onSubmit(): Promise<void> {
    if (!this.email.trim() || !this.password) {
      this.error = 'Email aur password dono daalo.';
      return;
    }

    this.loading = true;
    this.error = '';

    try {
      await this.auth.login(this.email.trim(), this.password);
      const back = this.route.snapshot.queryParamMap.get('returnUrl');
      this.router.navigateByUrl(back || '/dashboard');
    } catch (err: any) {
      this.error = err?.message || 'Login nahi ho paya. Dubara try karo.';
      this.loading = false;
      this.cdr.markForCheck();
    }
  }
}