import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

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

  sheet = viewChild<ElementRef<HTMLElement>>('sheet');

  invoice = signal<InvoiceDetail | null>(null);
  loading = signal(true);
  errorMsg = signal('');

  // Company ki details API me nahi aati, isliye fixed hain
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
    this.route.paramMap.subscribe((p) => {
      const id = p.get('id') ?? '';
      if (id) this.load(id);
      else this.fail('Invoice not found.');
    });
  }

  /* ---------- API ---------- */
  load(id?: string): void {
    const invoiceId = id ?? this.route.snapshot.paramMap.get('id') ?? '';
    if (!invoiceId) return this.fail('Invoice not found.');

    this.loading.set(true);
    this.errorMsg.set('');

    this.api.getInvoice(invoiceId).subscribe({
      next: (res) => {
        if (res?.status === 1 && res.invoice) {
          this.invoice.set(res.invoice);
        } else {
          this.invoice.set(null);
          this.errorMsg.set(res?.message || 'Invoice not found.');
        }
        this.loading.set(false);
      },
      error: () => this.fail('Could not load this invoice. Please try again.'),
    });
  }

  private fail(msg: string): void {
    this.invoice.set(null);
    this.errorMsg.set(msg);
    this.loading.set(false);
  }

  /* ---------- helpers ---------- */
  // API me khaali value "-" aati hai, use hata do
  clean(v: string | null | undefined): string {
    const s = (v ?? '').trim();
    return s === '-' ? '' : s;
  }

  customerName(i: InvoiceDetail): string {
    return [this.clean(i.firstName), this.clean(i.lastName)].filter(Boolean).join(' ');
  }

  // "Dehradun India 248001"
  customerPlace(i: InvoiceDetail): string {
    return [this.clean(i.cityname), this.clean(i.country), this.clean(i.zipcode)]
      .filter(Boolean)
      .join(' ');
  }

  money(n: number | null | undefined, cur: string | null): string {
    return `${(n ?? 0).toFixed(2)} ${cur ?? ''}`.trim();
  }

  num(n: number | null | undefined): string {
    return (n ?? 0).toFixed(2);
  }

  duration(i: InvoiceDetail): string {
    const unit = i.planDurationUnit ?? '';
    const plural = i.planDuration > 1 && unit ? 's' : '';
    return `${i.planDuration} ${unit}${plural}`.trim();
  }

  /* ---------- actions ---------- */
  goBack(): void {
    this.router.navigateByUrl('/my-invoices'); // apne invoices route ke hisaab se badalna
  }

  // Naya window nahi khulta: chhupe iframe me sirf invoice print hoti hai (1 page)
  print(): void {
    const el = this.sheet()?.nativeElement;
    if (!el) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((n) => n.outerHTML)
      .join('');

    const title = `Invoice ${this.invoice()?.invoiceNumber ?? ''}`;

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';

    const cleanup = (): void => {
      setTimeout(() => iframe.remove(), 500);
    };

    iframe.onload = (): void => {
      const win = iframe.contentWindow;
      if (!win) {
        cleanup();
        return;
      }

      win.onafterprint = cleanup;

      // Fonts / styles load hone ka thoda wait
      setTimeout(() => {
        win.focus();
        win.print();
      }, 400);

      // Safety: kuch na ho to 60s baad hata do
      setTimeout(() => iframe.remove(), 60000);
    };

    iframe.srcdoc =
      `<!doctype html><html><head><meta charset="utf-8"><base href="${document.baseURI}">` +
      `<title>${title}</title>${styles}` +
      `<style>html,body{margin:0;padding:0;background:#fff;}</style>` +
      `</head><body>${el.outerHTML}</body></html>`;

    document.body.appendChild(iframe);
  }
}
