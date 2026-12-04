import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom, timeout } from 'rxjs';
import { PasswordChangeError, PasswordFieldKey, PasswordInfo } from '../../../datatype';
import {
  MOCK_PASSWORD_INFO,
  PASSWORD_FIELDS,
  PASSWORD_PAGE_TEXT,
  PASSWORD_RESET_COOLDOWN,
  PASSWORD_RULES,
  PASSWORD_STRENGTH_LABELS,
  PASSWORD_STRONG_LENGTH,
} from '../../core/mock-data';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Common } from '../../core/common';
import { NotiPopupService } from '../../core/notipopup';

type ServerErr = { msg: string; val: string } | null;

// Dono APIs ka response isi shape ka hai (status 1 = success)
interface ApiReply {
  status?: number;
  message?: string;
}

// Minimum password length (save + sidebar label dono isi se chalte hain)
const MIN_LEN = 6;

// Server itne ms me jawab na de to request band (button atka na rahe)
const API_TIMEOUT_MS = 20000;

const WRONG_PASSWORD = 'Your current password is incorrect.';
const OFFLINE = 'Unable to reach the server. Please check your internet connection.';
const TOO_SLOW = 'The server is taking too long. Please try again.';

// Sirf ye rules save ke liye ZARURI hain.
// Baaki rules (case, num, sym) sidebar me tick hote hain par save nahi rokte.
const REQUIRED_RULES: string[] = [
  'len', // minimum length (MIN_LEN)
  'diff', // current password se alag
];

@Component({
  selector: 'app-change-password',
  imports: [CommonModule],
  templateUrl: './change-password.html',
  styleUrl: './change-password.scss',
})
export class ChangePassword implements OnInit, OnDestroy {
  readonly text = PASSWORD_PAGE_TEXT;
  readonly fields = PASSWORD_FIELDS;
  // Saare rules sidebar me dikhte hain. 'len' ka label MIN_LEN se banta hai.
  // required = true wale rules hi save rokte hain
  readonly rules = PASSWORD_RULES.map((r) => ({
    ...r,
    label: r.key === 'len' ? `At least ${MIN_LEN} characters` : r.label,
    required: REQUIRED_RULES.includes(r.key),
  }));
  readonly strengthLabels = PASSWORD_STRENGTH_LABELS;

  info: PasswordInfo = { lastChanged: '', email: '' };

  values: Record<PasswordFieldKey, string> = { current: '', next: '', confirm: '' };
  show: Record<PasswordFieldKey, boolean> = { current: false, next: false, confirm: false };
  serverErr: Record<'current' | 'next', ServerErr> = { current: null, next: null };

  capsOn = false;
  saving = false;
  submitted = false; // button dabane ke baad true (tab missing criteria ke errors dikhte hain)
  signOutOthers = true;

  // Forgot password dialog
  fpOpen = false;
  fpSent = false;
  fpBusy = false;
  fpLeft = 0;
  fpError = '';
  private fpTimer: any;
  private fpTrigger: HTMLElement | null = null;
  private destroyed = false;

  constructor(
    private host: ElementRef<HTMLElement>,
    private api: Api,
    private auth: Auth,
    private common: Common,
    private noti: NotiPopupService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    // Email real user ka (cookie se). lastChanged ki API nahi hai, isliye khali (hide rehta hai)
    this.info = { ...MOCK_PASSWORD_INFO, email: this.getEmail() };
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearInterval(this.fpTimer);
  }

  // Screen turant refresh (async ke baad zaroori, warna button atka reh jata hai)
  private render(): void {
    if (this.destroyed) return;
    this.cdr.detectChanges();
  }

  /* ---------- user data (Auth se) ---------- */
  private getEmail(): string {
    return this.auth.getMember()?.email || this.auth.getUser()?.email || '';
  }

  // Password encryptData1 se encrypt hota hai (login jaisa hi, "xxxx||" format)
  private encrypt(value: string): string {
    let enc: string | null | undefined;
    try {
      enc = this.common.encryptData1(value);
    } catch {
      enc = null;
    }
    if (!enc) throw this.toError(this.text.genericError);
    return enc;
  }

  /* ---------- validation / strength ---------- */
  private check(key: string): boolean {
    const c = this.values.current;
    const n = this.values.next;
    switch (key) {
      case 'len':
        return n.length >= MIN_LEN;
      case 'case':
        return /[a-z]/.test(n) && /[A-Z]/.test(n);
      case 'num':
        return /\d/.test(n);
      case 'sym':
        return /[^A-Za-z0-9\s]/.test(n);
      case 'diff':
        return !!n && n !== c;
      default:
        return false;
    }
  }

  // Saare rules ka tick (sidebar list isi se chalti hai)
  get passes(): boolean[] {
    return this.rules.map((r) => this.check(r.key));
  }

  // Sirf ZARURI rules (len + diff) poore hain ya nahi: save isi se decide hota hai
  get requiredOk(): boolean {
    return this.rules.every((r) => !r.required || this.check(r.key));
  }

  // Strength meter SAARE rules se nikalta hai, taaki meter kaam karta rahe
  get level(): number {
    const n = this.values.next;
    if (!n) return 0;
    const base =
      PASSWORD_RULES.filter((r) => r.key !== 'diff' && this.check(r.key)).length +
      (n.length >= PASSWORD_STRONG_LENGTH ? 1 : 0);
    return base <= 2 ? 1 : base === 3 ? 2 : base === 4 ? 3 : 4;
  }

  get confirmMsg(): { text: string; good: boolean } {
    const { next, confirm } = this.values;
    if (confirm && confirm !== next) return { text: this.text.mismatch, good: false };
    if (confirm && confirm === next) return { text: this.text.match, good: true };
    return { text: '', good: false };
  }

  // Field ke neeche ka message
  msgFor(key: PasswordFieldKey): { text: string; good: boolean } {
    if (key === 'confirm') {
      if (this.submitted && !this.values.confirm) {
        return { text: this.text.confirmRequired, good: false };
      }
      return this.confirmMsg;
    }

    const e = this.serverErr[key];
    if (e && e.val === this.values[key]) return { text: e.msg, good: false };

    if (this.submitted) {
      if (key === 'current' && !this.values.current) {
        return { text: this.text.currentRequired, good: false };
      }
      if (key === 'next' && !this.requiredOk) {
        return { text: this.text.rulesNotMet, good: false };
      }
    }
    return { text: '', good: false };
  }

  // Button disable nahi hota, bas submit par ye check hota hai
  get canSave(): boolean {
    return (
      !!this.values.current &&
      this.requiredOk &&
      !!this.values.confirm &&
      this.values.next === this.values.confirm
    );
  }

  /* ---------- events ---------- */
  onInput(key: PasswordFieldKey, e: Event): void {
    this.values[key] = (e.target as HTMLInputElement).value;
  }

  onSignOutChange(e: Event): void {
    this.signOutOthers = (e.target as HTMLInputElement).checked;
  }

  onCaps(e: KeyboardEvent): void {
    this.capsOn = !!(e.getModifierState && e.getModifierState('CapsLock'));
  }

  toggleShow(key: PasswordFieldKey): void {
    this.show[key] = !this.show[key];
    this.focusField(key);
  }

  eyeLabel(key: PasswordFieldKey, label: string): string {
    return (this.show[key] ? 'Hide ' : 'Show ') + label.toLowerCase();
  }

  private focusField(key: PasswordFieldKey): void {
    setTimeout(() =>
      this.host.nativeElement.querySelector<HTMLInputElement>('#pw-' + key)?.focus(),
    );
  }

  private focusFirstInvalid(): void {
    const keys: PasswordFieldKey[] = ['current', 'next', 'confirm'];
    const bad = keys.find((k) => {
      const m = this.msgFor(k);
      return m.text && !m.good;
    });
    if (bad) this.focusField(bad);
  }

  /* ---------- submit ---------- */
  async submit(e: Event): Promise<void> {
    e.preventDefault();
    if (this.saving) return;

    // Criteria poore nahi hain: API nahi chalegi, errors dikhao
    if (!this.canSave) {
      this.submitted = true;
      this.focusFirstInvalid();
      return;
    }

    this.saving = true;
    this.render(); // button turant "Updating" dikhe

    try {
      const message = await this.changePassword(this.values.current, this.values.next);
      this.info.lastChanged = new Date().toISOString().slice(0, 10);
      this.clearAll();
      this.saving = false;
      this.render();
      this.noti.success('Password changed', message || this.text.toastDone);
    } catch (err: any) {
      const f: 'current' | 'next' = err?.field === 'next' ? 'next' : 'current';
      const msg = err?.msg || this.text.genericError;
      this.serverErr[f] = { msg, val: this.values[f] };
      this.saving = false;
      this.render();
      this.noti.error(f === 'current' ? 'Wrong password' : 'Could not change password', msg);
      this.focusField(f);
    } finally {
      // Kuch bhi ho jaye, button wapas normal
      this.saving = false;
      this.render();
    }
  }

  // API: POST ${environment.core}/Member/ResetPassword
  // Payload: { memberId, curPassword, newPassword, clientIP, clientTimeStamp }
  // Response: { status: 1, message: "Password updated successfully", memberId }
  private async changePassword(current: string, next: string): Promise<string> {
    // Cookie wali encrypted member key (jaise "+yJ/lTcb...||"), jaisi hai waisi jaati hai
    const memberId = this.auth.getMemberKey();
    if (!memberId) throw this.toError(this.text.sessionError);

    // Password encryptData1 se (URL-safe, "||" wala)
    const curPassword = this.encrypt(current);
    const newPassword = this.encrypt(next);

    let res: ApiReply;
    try {
      res = (await firstValueFrom(
        this.api
          .resetPassword({
            memberId,
            curPassword,
            newPassword,
            clientIP: '',
            clientTimeStamp: new Date().toISOString(),
          })
          .pipe(timeout(API_TIMEOUT_MS)),
      )) as ApiReply;
    } catch (e: any) {
      const body = e?.error as ApiReply | undefined;

      // Server ne 20 sec tak jawab nahi diya
      if (e?.name === 'TimeoutError') {
        throw { field: 'current', msg: TOO_SLOW } as PasswordChangeError;
      }
      // Internet / server band
      if (!e?.status) {
        throw { field: 'current', msg: OFFLINE } as PasswordChangeError;
      }
      // Server crash (500+)
      if (e.status >= 500) {
        throw this.toError(body?.message);
      }
      // Baaki sab 4xx (400 / 401 / 403 ...) = galat current password
      throw {
        field: 'current',
        msg: body?.message?.trim() || WRONG_PASSWORD,
      } as PasswordChangeError;
    }

    if (res?.status !== 1) throw this.toError(res?.message);
    return res.message?.trim() || '';
  }

  // Backend message se decide karo error kis field ke neeche dikhana hai
  private toError(message?: string): PasswordChangeError {
    const msg = message?.trim() || this.text.genericError;
    const isCurrent = /current|incorrect|wrong|invalid/i.test(msg);
    const isNext = /new|same|weak|policy|previous|old/i.test(msg);
    const field: 'current' | 'next' = !isCurrent && isNext ? 'next' : 'current';
    return { field, msg };
  }

  private clearAll(): void {
    this.values = { current: '', next: '', confirm: '' };
    this.show = { current: false, next: false, confirm: false };
    this.serverErr = { current: null, next: null };
    this.capsOn = false;
    this.submitted = false;
  }

  /* ---------- last changed / email ---------- */
  get lastChangedText(): string {
    if (!this.info.lastChanged) return this.text.neverChanged;
    return new Date(this.info.lastChanged).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  get maskedEmail(): string {
    const [name = '', domain = ''] = (this.info.email || '').split('@');
    return (name[0] || '') + '***@' + domain;
  }

  /* ---------- forgot password dialog ---------- */
  openForgot(): void {
    this.fpTrigger = document.activeElement as HTMLElement;
    clearInterval(this.fpTimer);
    this.fpSent = false;
    this.fpError = '';
    this.fpOpen = true;
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#pw-fp-send')?.focus());
  }

  closeForgot(): void {
    if (this.fpBusy) return;
    this.fpOpen = false;
    clearInterval(this.fpTimer);
    this.fpTrigger?.focus?.();
  }

  async sendLink(): Promise<void> {
    if (this.fpBusy) return;
    this.fpBusy = true;
    this.fpError = '';
    this.render();

    try {
      const message = await this.sendResetLink(this.info.email);
      this.fpSent = true;
      this.startCooldown();
      this.fpBusy = false;
      this.render();
      this.noti.success('Email sent', message || 'We have sent you a reset password link.');
      setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#pw-fp-done')?.focus());
    } catch (e: any) {
      const msg =
        e?.name === 'TimeoutError'
          ? TOO_SLOW
          : e?.error?.message || e?.message || this.text.fpError;
      this.fpError = msg;
      this.fpBusy = false;
      this.render();
      this.noti.error('Could not send email', msg);
    } finally {
      this.fpBusy = false;
      this.render();
    }
  }

  // API: POST ${environment.accountsUrl}/ForgotPassword
  // Payload: { Email }  ->  Response: { status: 1, message: "We have sent you a reset password link..." }
  private async sendResetLink(email: string): Promise<string> {
    if (!email) throw new Error('Email not found. Please log in again.');
    const res = (await firstValueFrom(
      this.api.generateResetToken(email).pipe(timeout(API_TIMEOUT_MS)),
    )) as ApiReply;
    if (res?.status !== 1) throw { error: { message: res?.message } };
    return res.message?.trim() || '';
  }

  private startCooldown(): void {
    this.fpLeft = PASSWORD_RESET_COOLDOWN;
    clearInterval(this.fpTimer);
    this.fpTimer = setInterval(() => {
      this.fpLeft--;
      if (this.fpLeft <= 0) clearInterval(this.fpTimer);
      this.render(); // countdown screen par chalta rahe
    }, 1000);
  }

  get resendLabel(): string {
    if (this.fpBusy) return this.text.fpSending;
    return this.fpLeft > 0 ? `${this.text.fpResendIn} ${this.fpLeft}s` : this.text.fpResend;
  }

  // Esc se band + dialog ke andar Tab lock
  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (!this.fpOpen) return;
    if (e.key === 'Escape') {
      this.closeForgot();
      return;
    }
    if (e.key !== 'Tab') return;
    const btns = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.pw-dg button'),
    ).filter((b) => !b.disabled);
    if (!btns.length) {
      e.preventDefault();
      return;
    }
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      btns[btns.length - 1].focus();
    } else if (!e.shiftKey && (i === btns.length - 1 || i < 0)) {
      e.preventDefault();
      btns[0].focus();
    }
  }

  onOverlayClick(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.closeForgot();
  }
}