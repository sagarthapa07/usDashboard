import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { distinctUntilChanged, take } from 'rxjs';

import { InvoiceDetail } from '../../../datatype';
import { Api } from '../../core/api';

@Component({
  selector: 'app-my-invoice-details',
  imports: [],
  templateUrl: './my-invoice-details.html',
  styleUrl: './my-invoice-details.scss',
})
export class MyInvoiceDetails implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  sheet = viewChild<ElementRef<HTMLElement>>('sheet');

  invoice = signal<InvoiceDetail | null>(null);
  loading = signal(true);
  errorMsg = signal('');

  // Keep the existing invoice design / company information unchanged.
  readonly company = {
    name: 'FUNDS FOR NGOS INDIA PVT. LTD.',
    address:
      'Corporate Office: Ground Floor, 21, I.T Park, Sahastradhara Road, Dehradun - 248001, Uttarakhand, India',
    gstin: '05AACCF3955E1ZV',
    email: 'support@fundsforngos.org',
    primaryUrl: 'https://fundsforngos.org',
    premiumUrl: 'https://fundsforngospremium.com',
    supportUrl: 'https://support.fundsforngos.org/',
  };

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        distinctUntilChanged((a, b) => a.get('id') === b.get('id')),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((params) => this.load(params.get('id') ?? ''));
  }

  load(id?: string): void {
    const invoiceIndex = id ?? this.route.snapshot.paramMap.get('id') ?? '';
    // Route /invoice/:id must carry numeric invoiceIndex (e.g. 181).
    if (!/^\d+$/.test(invoiceIndex) || Number(invoiceIndex) <= 0) {
      this.fail('Invalid invoice number. Please open it from My Invoices.');
      return;
    }

    this.loading.set(true);
    this.errorMsg.set('');
    this.invoice.set(null);

    this.api
      .getInvoice(invoiceIndex)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          if (res?.successCode === 1 && res?.invoice && !Array.isArray(res.invoice)) {
            // The web API returns invoiceIndex and omits tax fields.
            // Tax rows are shown only when fields are actually present.
            this.invoice.set(res.invoice as InvoiceDetail);
            this.errorMsg.set('');
          } else {
            this.invoice.set(null);
            this.errorMsg.set(res?.message || 'Invoice not found.');
          }
          this.loading.set(false);
        },
        error: (err: any) => {
          const message =
            err?.status === 401 || err?.status === 403
              ? 'Your session is not authorized for this invoice. Please sign in again.'
              : err?.error?.message || 'Could not load this invoice. Please try again.';
          this.fail(message);
        },
      });
  }

  private fail(message: string): void {
    this.invoice.set(null);
    this.errorMsg.set(message);
    this.loading.set(false);
  }

  // Old API uses "-" and "_" for empty values.
  clean(value: string | null | undefined): string {
    const s = String(value ?? '').trim();
    return s === '-' || s === '_' ? '' : s;
  }

  customerName(i: InvoiceDetail): string {
    return [this.clean(i.firstName), this.clean(i.lastName)].filter(Boolean).join(' ');
  }

  customerPlace(i: InvoiceDetail): string {
    return [
      this.clean(i.cityname),
      this.clean(i.statename),
      this.clean(i.country),
      this.clean(i.zipcode),
    ]
      .filter(Boolean)
      .join(', ');
  }

  money(value: number | null | undefined, currency: string | null): string {
    const amount = Number(value ?? 0);
    const formatted = Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
    return `${formatted} ${currency ?? ''}`.trim();
  }

  num(value: number | null | undefined): string {
    const amount = Number(value ?? 0);
    return Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
  }

  duration(i: InvoiceDetail): string {
    const amount = Number(i.planDuration ?? 0);
    const unit = String(i.planDurationUnit ?? '').trim();
    return amount > 0 ? `${amount} ${unit}${amount > 1 && unit ? 's' : ''}`.trim() : '—';
  }

  // Prevent fabricated zero-tax rows: sample GetInvoiceById has NO GST keys.
  hasTax(i: InvoiceDetail, kind: 'cgst' | 'sgst' | 'igst'): boolean {
    const row = i as unknown as Record<string, unknown>;
    const percent = row[`${kind}percent`];
    const amount = row[`${kind}amount`];
    return (
      percent !== null &&
      percent !== undefined &&
      amount !== null &&
      amount !== undefined &&
      (Number(percent) !== 0 || Number(amount) !== 0)
    );
  }

  hasTotalGst(i: InvoiceDetail): boolean {
    const row = i as unknown as Record<string, unknown>;
    const n = row['totalGst'];
    return n !== null && n !== undefined && Number.isFinite(Number(n)) && Number(n) !== 0;
  }

  goBack(): void {
    this.router.navigateByUrl('/my-invoices');
  }

  // Print only the invoice sheet in a hidden iframe, keeping the original CSS.
  print(): void {
    const el = this.sheet()?.nativeElement;
    if (!el || typeof document === 'undefined') return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((node) => node.outerHTML)
      .join('');
    const safeTitle = String(this.invoice()?.invoiceNumber ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const safeBase = String(document.baseURI).replace(/"/g, '&quot;');

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    const cleanup = (): void => {
      setTimeout(() => {
        iframe.remove();
      }, 500);
    };

    iframe.onload = (): void => {
      const win = iframe.contentWindow;
      if (!win) return cleanup();
      win.onafterprint = cleanup;
      setTimeout(() => {
        win.focus();
        win.print();
      }, 400);
      setTimeout(() => iframe.remove(), 60000);
    };

    iframe.srcdoc =
      `<!doctype html><html><head><meta charset="utf-8"><base href="${safeBase}">` +
      `<title>Invoice ${safeTitle}</title>${styles}` +
      '<style>html,body{margin:0;padding:0;background:#fff;}</style>' +
      `</head><body>${el.outerHTML}</body></html>`;
    document.body.appendChild(iframe);
  }
}
