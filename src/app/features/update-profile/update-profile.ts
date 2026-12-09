import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { Api } from '../../core/api';
import { RegisteredMember, UpdateMemberRequest } from '../../../datatype';
import { Auth } from '../../core/auth';
import { NotiPopupService, NotiType } from '../../core/notipopup';
import { FA_STATES, PROFILE_MIN_INTERESTS } from '../../core/mock-data';

interface Section {
  key: 'personal' | 'address' | 'interests';
  id: string;
  label: string;
  title: string;
  subtitle: string;
}

interface Badge {
  label: string;
  ok?: boolean;
}

// Har section ke kaun se fields strength me ginne hain
const SECTION_FIELDS: Record<string, string[]> = {
  personal: ['name', 'email', 'phone'],
  address: ['address', 'city', 'zip', 'state', 'country'],
};

// API me khali value "-" ya "_" aati hai. Use khali maanna hai
const clean = (v: unknown): string => {
  const s = String(v ?? '').trim();
  return /^[-_\s]*$/.test(s) ? '' : s;
};

// Areas aur States ki response me list/name ke possible keys
const AREA_LIST_KEYS = [
  'fundingIssues',
  'focusIssues',
  'focusAreas',
  'areas',
  'alertAreas',
  'issues',
];
const AREA_NAME_KEYS = ['issue', 'issueName', 'areaName', 'name', 'title', 'label'];
const STATE_LIST_KEYS = ['fundingStates', 'focusStates', 'states', 'alertStates', 'countries'];
const STATE_NAME_KEYS = ['state', 'stateName', 'name', 'countryname', 'title', 'label'];

@Component({
  selector: 'app-update-profile',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './update-profile.html',
  styleUrl: './update-profile.scss',
})
export class UpdateProfile implements AfterViewInit, OnDestroy {
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);
  private noti = inject(NotiPopupService);

  sections: Section[] = [
    {
      key: 'personal',
      id: 'pf-s-personal',
      label: 'Personal details',
      title: 'Personal details',
      subtitle: 'This is how we address you and where we send grant alerts.',
    },
    {
      key: 'address',
      id: 'pf-s-addr',
      label: 'Address',
      title: 'Address',
      subtitle: 'Used on invoices and for location-based grants.',
    },
    {
      key: 'interests',
      id: 'pf-s-int',
      label: 'Funding interests',
      title: 'Funding interests',
      subtitle: 'The areas and states you selected in Funding Alerts.',
    },
  ];

  stateOptions: string[] = [...FA_STATES];
  form: FormGroup;

  // ----- API data -----
  member: RegisteredMember | null = null;
  badges: Badge[] = [];
  interests = signal<string[]>([]); // Funding Alerts ke selected areas
  alertStates = signal<string[]>([]); // Funding Alerts ke selected states

  // ----- UI state -----
  loading = true;
  loadError = '';
  areasLoading = signal(true);
  statesLoading = signal(true);
  saving = false;
  submitted = false;
  isDirty = false;
  strength = 0;
  strengthText = 'Complete every section';
  counts: Record<string, string> = {};
  countsDone: Record<string, boolean> = {};
  activeSection = 'pf-s-personal';

  private savedJson = '';
  private observer?: IntersectionObserver;

  // Guards: API ek hi baar chale
  private profileLoading = false; // profile API chal rahi ho to dobara nahi
  private interestsLoadedFor = 0; // is memberId ke funding interests load ho chuke

  private beforeUnload = (e: BeforeUnloadEvent) => {
    if (this.isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  };

  constructor(
    private fb: FormBuilder,
    private host: ElementRef<HTMLElement>,
    private api: Api,
    private auth: Auth,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {
    this.form = this.fb.nonNullable.group({
      name: ['', Validators.required],
      email: [{ value: '', disabled: true }],
      phone: ['', Validators.pattern(/^[+\d][\d\s\-()]{6,}$/)],
      address: ['', Validators.required],
      city: ['', Validators.required],
      zip: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9\- ]{3,10}$/)]],
      state: ['', Validators.required],
      country: [{ value: '', disabled: true }],
    });

    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.refresh());

    this.loadProfile();
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    window.addEventListener('beforeunload', this.beforeUnload);

    // scroll karte waqt left menu me section highlight
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) this.activeSection = en.target.id;
        });
      },
      { rootMargin: '-20% 0px -65% 0px' },
    );
    this.host.nativeElement.querySelectorAll('.pf-sec').forEach((s) => this.observer?.observe(s));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('beforeunload', this.beforeUnload);
    }
  }

  /* =====================================================
     LOAD: POST Member/GetMemberByEmailId
     ===================================================== */
  loadProfile(): void {
    if (this.profileLoading) return;

    const email = this.auth.getMember()?.email || this.auth.getUser()?.email || '';
    if (!email) {
      this.loading = false;
      this.loadError = 'Could not find your account email. Please sign in again.';
      this.cdr.markForCheck();
      return;
    }

    this.profileLoading = true;
    this.loading = true;
    this.loadError = '';

    this.api
      .getMemberProfileByEmail(email)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.profileLoading = false;
          // New webapi response: { status: 200, successCode: 1, registeredMember }
          const m = res?.registeredMember;
          if (res?.successCode !== 1 || !m) {
            this.loading = false;
            this.loadError = res?.message || 'Could not load your profile.';
            this.cdr.markForCheck();
            return;
          }
          this.member = m;
          this.applyMember(m);
          this.loading = false;
          this.cdr.markForCheck?.();
          this.loadInterests(m.memberIndex); // guard andar hai, ek hi baar chalega
        },
        error: (err) => {
          this.profileLoading = false;
          this.loading = false;
          this.loadError = err?.status === 401
            ? 'Your login session is not authorized for this request. Please sign in again.'
            : err?.error?.message || 'Could not load your profile. Please try again.';
          this.cdr.markForCheck();
        },
      });
  }

  /* =====================================================
     FUNDING INTERESTS (sirf EK baar)
     Areas : GET /Alert/GetAlertAreas?memberId=..
     States: GET /Alert/GetAlertStates?memberId=..
     ===================================================== */
  private loadInterests(memberIndex: number): void {
    const id = Number(memberIndex || this.auth.getMemberId() || 0);
    if (!id) {
      this.areasLoading.set(false);
      this.statesLoading.set(false);
      this.refresh();
      return;
    }

    // Is member ke liye pehle hi load ho chuka -> API dobara nahi
    if (this.interestsLoadedFor === id) return;
    this.interestsLoadedFor = id;

    this.areasLoading.set(true);
    this.statesLoading.set(true);

    // Areas
    this.api
      .getAlertAreas(id)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.interests.set(this.safeNames(res, AREA_LIST_KEYS, AREA_NAME_KEYS));
          this.areasLoading.set(false);
          this.refresh();
        },
        error: (err) => {
          console.error('GetAlertAreas error:', err);
          this.interests.set([]);
          this.areasLoading.set(false);
          this.refresh();
        },
      });

    // States
    this.api
      .getAlertStates(id)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.alertStates.set(this.safeNames(res, STATE_LIST_KEYS, STATE_NAME_KEYS));
          this.statesLoading.set(false);
          this.refresh();
        },
        error: (err) => {
          console.error('GetAlertStates error:', err);
          this.alertStates.set([]);
          this.statesLoading.set(false);
          this.refresh();
        },
      });
  }

  private applyMember(m: RegisteredMember): void {
    const state = clean(m.stateProvince);
    // State list me na ho to option bana do, warna select khali dikhega
    if (state && !this.stateOptions.includes(state)) {
      this.stateOptions = [...this.stateOptions, state];
    }

    this.form.reset({
      // lastName "-" aaye to name me "-" na jude, isliye har part alag clean
      name: [clean(m.firstName), clean(m.lastName)].filter(Boolean).join(' '),
      email: clean(m.emailAddress),
      phone: clean(m.phoneNumber),
      address: clean(m.address),
      city: clean(m.city),
      zip: clean(m.zipPostalCode),
      state,
      country: clean(m.country),
    });

    this.savedJson = JSON.stringify(this.form.getRawValue());
    this.submitted = false;
    this.badges = this.buildBadges(m);
    this.refresh();
  }

  private buildBadges(m: RegisteredMember): Badge[] {
    const out: Badge[] = [];

    const status = String(m.memberStatus ?? '')
      .trim()
      .toLowerCase();
    if (status) {
      const active = status === 'active';
      out.push({
        label: active
          ? 'Active member'
          : `${status.charAt(0).toUpperCase()}${status.slice(1)} member`,
        ok: active,
      });
    }

    if (clean(m.seletectedPlan)) out.push({ label: m.seletectedPlan });

    if (m.expiryDate) {
      const d = new Date(m.expiryDate);
      if (!isNaN(d.getTime())) {
        out.push({
          label: `Expires ${d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}`,
        });
      }
    }
    return out;
  }

  // Kuch bhi galat aaye to loading atke nahi, khali list mil jaye
  private safeNames(res: any, listKeys: string[], nameKeys: string[]): string[] {
    try {
      return this.extractNames(res, listKeys, nameKeys);
    } catch (e) {
      console.error('extractNames failed:', e, res);
      return [];
    }
  }

  // Response se naam nikalta hai (areas aur states dono ke liye)
  private extractNames(res: any, listKeys: string[], nameKeys: string[]): string[] {
    let list: any = [];

    if (Array.isArray(res)) {
      list = res;
    } else {
      const keys = [...listKeys, 'result', 'data'];
      list = keys.map((k) => res?.[k]).find((v) => Array.isArray(v)) ?? [];
    }
    if (!Array.isArray(list)) return [];

    return list
      .filter((i: any) =>
        typeof i === 'object' && i ? !!(i.isSelected ?? i.selected ?? i.checked ?? true) : true,
      )
      .map((i: any) => {
        if (typeof i === 'string') return i;
        const k = nameKeys.find((key) => typeof i?.[key] === 'string' && i[key].trim());
        return k ? String(i[k]) : '';
      })
      .map((s: string) => s.trim())
      .filter(Boolean);
  }

  /* =====================================================
     SAVE: UpdateMember, phir profile dobara (funding APIs dobara nahi)
     ===================================================== */
  save(): void {
    if (this.saving) return;

    this.submitted = true;
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.notify('error', 'Check your details', 'Fix the highlighted fields.');
      this.scrollToFirstError();
      return;
    }
    if (!this.member) {
      this.notify('error', 'Profile not loaded', 'Please wait for your profile to load.');
      return;
    }

    const m = this.member;
    const v = this.form.getRawValue();

    const payload: UpdateMemberRequest = {
      memberId: String(m.memberIndex),
      memberName: String(v['name']).trim(),
      memberEmail: m.emailAddress || String(v['email']),
      memberPassword: '',
      country: m.country || String(v['country']),
      countryId: String(m.countryIndex),
      contactNo: String(v['phone']).trim(),
      state: String(v['state']).trim(),
      city: String(v['city']).trim(),
      address: String(v['address']).trim(),
      zipCode: String(v['zip']).trim(),
      planId: String(m.planIndex),
      clientTime: new Date().toISOString(),
      refURL: m.referenceUrl || '',
      regMode: m.countryType || '',
      ipAddress: '',
    };

    this.saving = true;
    this.api
      .updateMember(payload)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving = false;
          if (res?.successCode === 1) {
            this.notify(
              'success',
              'Profile updated',
              res.message || 'Your changes have been saved.',
            );
            // Server accepted the update. Preserve the saved baseline immediately.
            this.savedJson = JSON.stringify(this.form.getRawValue());
            this.refresh();
            this.reloadMember();
          } else {
            console.error('UpdateMember failed:', res);
            this.notify('error', 'Update failed', res?.message || 'Could not update your profile.');
          }
        },
        error: (err) => {
          console.error('UpdateMember error:', err);
          this.saving = false;
          this.notify(
            'error',
            'Update failed',
            err?.error?.message || 'Could not update your profile. Please try again.',
          );
        },
      });
  }

  // Save ke baad fresh data (loading dim kiye bina)
  private reloadMember(): void {
    const email = this.member?.emailAddress || this.auth.getMember()?.email || '';
    if (!email) return;

    this.api
      .getMemberProfileByEmail(email)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          // Re-load from the same POST endpoint (not the old core GET API).
          if (res?.successCode === 1 && res.registeredMember) {
            this.member = res.registeredMember;
            this.applyMember(res.registeredMember);
          }
        },
      });
  }

  discard(): void {
    if (!this.savedJson) return;
    this.form.reset(JSON.parse(this.savedJson));
    this.submitted = false;
    this.refresh();
  }

  /* ---------- template helpers ---------- */
  bad(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || this.submitted);
  }

  get initials(): string {
    const n: string = this.form.get('name')?.value || '';
    return (
      n
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0])
        .join('') || '?'
    ).toUpperCase();
  }

  get heroName(): string {
    return this.form.get('name')?.value || 'Your name';
  }

  get heroSub(): string {
    return this.form.get('email')?.value || '';
  }

  countFor(key: string): string {
    return this.counts[key] ?? '';
  }

  /* ---------- scroll ---------- */
  goTo(ev: Event, id: string): void {
    ev.preventDefault();
    const el = this.host.nativeElement.querySelector('#' + id);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  private scrollToFirstError(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    setTimeout(() => {
      const el = this.host.nativeElement.querySelector('.pf-bad') as HTMLElement | null;
      el?.scrollIntoView({ block: 'center' });
      el?.querySelector<HTMLElement>('input, select, textarea')?.focus();
    });
  }

  /* ---------- strength / dirty ---------- */
  private refresh(): void {
    this.isDirty = JSON.stringify(this.form.getRawValue()) !== this.savedJson;

    let done = 0;
    let total = 0;

    Object.keys(SECTION_FIELDS).forEach((key) => {
      const fields = SECTION_FIELDS[key];
      const ok = fields.filter((f) => {
        const c = this.form.get(f)!;
        return clean(c.value) !== '' && (c.disabled || c.valid);
      }).length;
      done += ok;
      total += fields.length;
      this.counts[key] = `${ok}/${fields.length}`;
      this.countsDone[key] = ok === fields.length;
    });

    const ni = this.interests().length;
    const ns = this.alertStates().length;
    done += Math.min(ni, PROFILE_MIN_INTERESTS);
    total += PROFILE_MIN_INTERESTS;
    this.counts['interests'] = `${ni} areas, ${ns} states`;
    this.countsDone['interests'] = ni > 0 && ns > 0;

    this.strength = Math.round((done / total) * 100);
    this.strengthText =
      this.strength === 100
        ? 'All set, nice work'
        : this.strength >= 70
          ? 'Almost there'
          : 'Add a few more details';

    this.cdr.markForCheck?.();
  }

  /* ---------- notification popup ---------- */
  private notify(type: NotiType, title: string, message: string): void {
    this.noti.show(type, message, title);
  }

  /* ---------- Ctrl+S ---------- */
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (this.isDirty) this.save();
    }
  }
}