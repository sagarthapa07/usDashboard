import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../../core/api';

// memberKey looks like: q4kvSpcHhvH7Ldy5EfUsZA||
const MEMBER_KEY_REGEX = /[A-Za-z0-9+/=_-]{8,}\|\|/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface StoredEntry {
  name: string;
  value: string;
}

@Component({
  selector: 'app-update-payment',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './update-payment.html',
  styleUrl: './update-payment.scss',
})
export class UpdatePayment implements OnInit {
  // ----- static text -----
  readonly text = {
    title: 'Update payment details',
    subtitle: 'Manage the payment method used for your membership.',
    cardTitle: 'Payment method on file',
    planLabel: 'Plan',
    methodLabel: 'Payment method',
    receiptsLabel: 'Receipts sent to',
    nameLabel: 'Name',
    phoneLabel: 'Phone',
    addressLabel: 'Billing address',
    updateBtn: 'Update your card',
    defaultNote: 'You will be taken to a secure page to update your payment details.',
    howTitle: 'How it works',
    secTitle: 'Your payment details are safe',
    invoicesLink: 'View my invoices',
  };

  // ----- API 1: GetPaymentDetail -----
  paymentMode = '';
  redirectUrl = '';
  infoText = '';

  // ----- API 2: GetMemberByEmail -----
  planName = '';
  email = '';
  fullName = '';
  phone = '';
  address = '';

  errorMsg = '';
  redirecting = false;

  constructor(
    private api: Api,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.load();
  }

  /* ---------- read member key + email from cookie / storage ---------- */
  private collectEntries(): StoredEntry[] {
    const out: StoredEntry[] = [];

    const add = (name: string, raw: string, depth = 0) => {
      let v = raw;
      try {
        v = decodeURIComponent(raw);
      } catch {}
      v = v.replace(/^"|"$/g, '').trim();
      if (!v) return;
      out.push({ name, value: v });

      if (depth < 3 && (v.startsWith('{') || v.startsWith('['))) {
        try {
          const obj = JSON.parse(v);
          Object.entries(obj).forEach(([k, val]) => {
            if (typeof val === 'string') add(k, val, depth + 1);
            else if (val && typeof val === 'object') add(k, JSON.stringify(val), depth + 1);
          });
        } catch {}
      }
    };

    document.cookie.split('; ').forEach((c) => {
      const i = c.indexOf('=');
      if (i > 0) add(c.substring(0, i), c.substring(i + 1));
    });

    for (const store of [localStorage, sessionStorage]) {
      try {
        for (let i = 0; i < store.length; i++) {
          const k = store.key(i);
          if (k) add(k, store.getItem(k) ?? '');
        }
      } catch {}
    }
    return out;
  }

  private findMemberKey(entries: StoredEntry[]): string {
    const candidates = entries
      .filter((e) => !/pass|pwd|token/i.test(e.name)) // skip password-like values
      .filter((e) => MEMBER_KEY_REGEX.test(e.value))
      .sort((a, b) => Number(/member/i.test(b.name)) - Number(/member/i.test(a.name)));

    return candidates.length ? (candidates[0].value.match(MEMBER_KEY_REGEX)?.[0] ?? '') : '';
  }

  private findEmail(entries: StoredEntry[]): string {
    return entries.find((e) => EMAIL_REGEX.test(e.value))?.value ?? '';
  }

  /* ---------- load data ---------- */
  load(): void {
    const entries = this.collectEntries();
    const memberKey = this.findMemberKey(entries);
    const memberEmail = this.findEmail(entries);

    if (!memberKey) {
      this.errorMsg = 'Member key not found. Please log in again.';
      return;
    }

    // API 1: payment mode + redirect link
    this.api.getPaymentDetail(memberKey).subscribe({
      next: (res) => {
        const p = res?.updatePage;
        if (res?.status === 1 && p) {
          this.paymentMode = p.paymentMode;
          this.redirectUrl = p.redirectUrl;
          this.infoText = p.textMessage;
        } else {
          this.errorMsg = res?.message || 'Payment details could not be found.';
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMsg = 'Could not load payment details. Please try again.';
        this.cdr.markForCheck();
      },
    });

    // API 2: plan, email, name, phone, address
    if (!memberEmail) return;
    this.email = memberEmail;

    this.api.getMemberProfileByEmail(memberEmail).subscribe({
      next: (res: any) => {
        const m = res?.member ?? {};
        this.planName = m.seletectedPlan ?? m.selectedPlan ?? ''; // backend spells it "seletectedPlan"
        this.email = m.emailAddress ?? memberEmail;
        this.fullName = [m.firstName, m.lastName]
          .filter((x) => x && x !== '-')
          .join(' ')
          .trim();
        this.phone = m.phoneNumber ?? '';
        this.address = [
          ...String(m.address ?? '').split('|'),
          m.city,
          m.stateProvince,
          m.zipPostalCode,
          m.country,
        ]
          .map((x) => (x ?? '').toString().trim())
          .filter(Boolean)
          .join(', ');
        this.cdr.markForCheck();
      },
    });
  }

  /* ---------- display helpers ---------- */
  // "INR9999_fundsforNGOs Premium Standard Membership-India" -> removes the "INR9999_" prefix
  get planDisplay(): string {
    return this.planName.replace(/^[A-Za-z]+\d+_/, '');
  }

  get isStripe(): boolean {
    return /stripe/i.test(this.paymentMode);
  }

  get steps(): { title: string; text: string }[] {
    if (this.isStripe) {
      return [
        { title: this.text.updateBtn, text: 'You will be taken to a secure Stripe page.' },
        {
          title: 'Enter your new card on Stripe',
          text: 'Your old card stays active until the new one is accepted.',
        },
        { title: 'Come back here', text: 'Your membership stays active the whole time.' },
      ];
    }
    return [
      { title: this.text.updateBtn, text: 'Use the link provided to update your payment details.' },
      {
        title: 'Follow the instructions',
        text: 'Complete the update with the page or team you are redirected to.',
      },
      { title: 'Come back here', text: 'Your membership stays active the whole time.' },
    ];
  }

  get securityText(): string {
    return this.isStripe
      ? "Card details are entered on Stripe's secure page. We never see or store your full card number."
      : 'Your payment is managed securely by your payment provider. We never see or store your full card number.';
  }

  /* ---------- redirect (no confirm dialog) ---------- */
  go(): void {
    if (!/^(https?:\/\/|mailto:)/i.test(this.redirectUrl)) return;
    this.redirecting = true;
    window.location.href = this.redirectUrl;
  }
}