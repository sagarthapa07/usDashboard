import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, catchError, map, of, switchMap, take, throwError } from 'rxjs';

import { InvoiceItem, InvoiceStatus } from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { INVOICE_COLUMNS, INVOICE_PAGE_TEXT } from '../../core/mock-data';

// Actual POST /Invoice/GetInvoices response: "invoice" (singular array),
// "invoiceIndex" (numeric primary key), status: 200, successCode: 1.
interface InvoiceWebRow {
  invoiceIndex: number | string;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  planName?: string | null;
  planAmount: number | null;
  planDuration: number | null;
  planDurationUnit: string | null;
  planExpiryDate: string | null;
  extendedExpiryDate: string | null;
  currency: string | null;
  netInvoiceAmount: number | null;
  paymentMode: string | null;
  transactionStatus: string | null;
  invStatus: string | null;
}

interface InvoicesWebResponse {
  status?: number;
  successCode?: number;
  message?: string | null;
  invoice?: InvoiceWebRow[] | null;
}

@Component({
  selector: 'app-my-invoices',
  imports: [DatePipe, RouterLink],
  templateUrl: './my-invoices.html',
  styleUrl: './my-invoices.scss',
})
export class MyInvoices implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  private destroyRef = inject(DestroyRef);

  readonly text = INVOICE_PAGE_TEXT;
  readonly columns = INVOICE_COLUMNS;

  invoices = signal<InvoiceItem[]>([]);
  loading = signal(true);
  errorMsg = signal('');

  // YYYY-MM-DD dates are sortable; most recent invoice first.
  sortedInvoices = computed(() =>
    [...this.invoices()].sort((a, b) => b.date.localeCompare(a.date)),
  );

  ngOnInit(): void {
    this.load();
  }

  // Auth.getMemberId() is preferred. Some older sessions hold an encrypted key;
  // only then ask the existing decrypt API for the numeric member ID.
  private numericMemberId(): Observable<number> {
    const id = Number(this.auth.getMemberId());
    if (Number.isSafeInteger(id) && id > 0) return of(id);

    const key = this.auth.getMemberKey();
    if (!key) return of(0);
    if (/^\d+$/.test(key)) return of(Number(key));

    return this.api.decryptData(key).pipe(
      map((res: any) => Number(res?.data ?? 0)),
      map((value) => (Number.isSafeInteger(value) && value > 0 ? value : 0)),
      catchError(() => of(0)),
    );
  }

  load(): void {
    if (this.loading() && this.invoices().length > 0) return;

    this.loading.set(true);
    this.errorMsg.set('');

    this.numericMemberId()
      .pipe(
        switchMap((id) => {
          if (!id) {
            return throwError(() => new Error('Account ID not found. Please log in again.'));
          }
          return this.api.getInvoices(id);
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data: unknown) => {
          const res = data as InvoicesWebResponse;
          if (res?.successCode === 1 && Array.isArray(res.invoice)) {
            this.invoices.set(
              res.invoice
                .filter((x) => Number(x?.invoiceIndex) > 0)
                .map((x) => this.toItem(x)),
            );
            this.errorMsg.set('');
          } else {
            this.invoices.set([]);
            this.errorMsg.set(
              res?.successCode === 1
                ? 'Unexpected invoices response: invoice list is missing.'
                : res?.message || 'Could not load your invoices.',
            );
          }
          this.loading.set(false);
        },
        error: (err: any) => {
          this.invoices.set([]);
          this.errorMsg.set(this.httpError(err));
          this.loading.set(false);
        },
      });
  }

  private httpError(err: any): string {
    if (err?.status === 401 || err?.status === 403) {
      return 'Your session is not authorized for invoices. Please sign in again.';
    }
    if (err instanceof Error && err.message) return err.message;
    return err?.error?.message || 'Could not load your invoices. Please try again.';
  }

  private toItem(x: InvoiceWebRow): InvoiceItem {
    const duration = Number(x.planDuration ?? 0);
    const unit = String(x.planDurationUnit ?? '').trim();
    const planName = String(x.planName ?? '').trim();
    const plan = planName && planName !== '-' ? planName : 'Membership plan';

    return {
      // The route /invoice/:id and the GetInvoiceById API expect invoiceIndex.
      recordId: String(x.invoiceIndex),
      id: x.invoiceNumber || String(x.invoiceIndex),
      date: this.toIso(x.invoiceDate),
      plan,
      net: this.amount(x.netInvoiceAmount, x.currency),
      via: x.paymentMode || '—',
      dur: duration > 0 ? `${duration} ${unit}${duration > 1 && unit ? 's' : ''}`.trim() : '—',
      end: this.toIso(x.extendedExpiryDate || x.planExpiryDate),
      status: this.toStatus(x.transactionStatus || x.invStatus),
    };
  }

  private amount(value: number | null, currency: string | null): string {
    if (value === null || value === undefined) return '—';
    const num = Number(value);
    if (!Number.isFinite(num)) return '—';
    const amount = num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${currency || ''} ${amount}`.trim();
  }

  // "December 13, 2024" -> "2024-12-13".
  private toIso(value: string | null): string {
    if (!value) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  private toStatus(value: string | null): InvoiceStatus {
    const status = String(value || '').toLowerCase().trim();
    if (status === 'success' || status === 'paid' || status === 'completed') return 'Success';
    if (/fail|cancel|declin|reject|refund/.test(status)) return 'Failed';
    return 'Pending';
  }

  statusClass(status: InvoiceStatus): string {
    return status.toLowerCase();
  }
}