import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { InvoiceApiItem, InvoiceItem, InvoiceStatus } from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { INVOICE_COLUMNS, INVOICE_PAGE_TEXT } from '../../core/mock-data';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-my-invoices',
  imports: [DatePipe, RouterLink],
  templateUrl: './my-invoices.html',
  styleUrl: './my-invoices.scss',
})
export class MyInvoices implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);

  text = INVOICE_PAGE_TEXT;
  columns = INVOICE_COLUMNS;

  invoices = signal<InvoiceItem[]>([]);
  loading = signal(true);
  errorMsg = signal('');

  // Naye invoice sabse upar
  sortedInvoices = computed(() => [...this.invoices()].sort((a, b) => (a.date < b.date ? 1 : -1)));

  ngOnInit(): void {
    this.load();
  }

  /* ---------- API ---------- */
  load(): void {
    const memberKey = this.auth.getMemberKey();

    if (!memberKey) {
      this.loading.set(false);
      this.errorMsg.set('Please log in again to see your invoices.');
      return;
    }

    this.loading.set(true);
    this.errorMsg.set('');

    this.api.getInvoices(memberKey).subscribe({
      next: (res) => {
        if (res?.status === 1) {
          this.invoices.set((res.invoices ?? []).map((x) => this.toItem(x)));
        } else {
          this.invoices.set([]);
          this.errorMsg.set(res?.message || 'Could not load your invoices.');
        }
        this.loading.set(false);
      },
      error: () => {
        this.errorMsg.set('Could not load your invoices. Please try again.');
        this.loading.set(false);
      },
    });
  }

  /* ---------- API item -> table row ---------- */
  private toItem(x: InvoiceApiItem): InvoiceItem {
    const cur = x.currency ?? '';
    const unit = x.planDurationUnit ?? '';
    const plural = x.planDuration > 1 && unit ? 's' : '';

    return {
      recordId: x.id,
      id: x.invoiceNumber,
      date: this.toIso(x.invoiceDate),
      plan: `${cur} ${x.planAmount}`.trim(),
      net: `${cur} ${x.netInvoiceAmount}`.trim(),
      via: x.paymentMode ?? '-',
      dur: `${x.planDuration} ${unit}${plural}`.trim(),
      end: this.toIso(x.extendedExpiryDate || x.planExpiryDate),
      status: this.toStatus(x.transactionStatus || x.invStatus),
    };
  }

  // "September 11, 2024" -> "2024-09-11"
  private toIso(s: string | null): string {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d.getTime())) return '';
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  // "SUCCESS" / "Paid" -> Success, "FAILED" -> Failed, baaki Pending
  private toStatus(s: string | null): InvoiceStatus {
    const v = (s ?? '').trim().toLowerCase();
    if (v === 'success' || v === 'paid') return 'Success';
    if (v.includes('fail') || v.includes('cancel') || v.includes('declin')) return 'Failed';
    return 'Pending';
  }

  // Status badge ka colour class: success / pending / failed
  statusClass(status: InvoiceStatus): string {
    return status.toLowerCase();
  }
}
