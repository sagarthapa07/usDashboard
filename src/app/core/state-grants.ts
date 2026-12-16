import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  from,
  map,
  mergeMap,
  of,
  switchMap,
  timeout,
} from 'rxjs';
import { StateCountyGrantsRequest } from '../../datatype';
import { US_STATE_PATHS } from '../features/grant-map/us-map-data';
import { Api } from './api';
import { Auth } from './auth';
import { rangeAmount } from './grant-utils';

const CACHE_KEY = 'gfu_state_grants';
const CACHE_MS = 15 * 60_000;
const PARALLEL = 6; // ek saath itni hi requests
const MAX_LIST = 15_000; // isse badi list funding ke liye nahi mangate

export const ALL_STATES = ''; // poore US ki key

/* Har state me kitni grants hain. Grant Map aur Funding Insights dono yahin se lete hain.
   API wahi hai jo "Grant by States/Counties" page ki hai, isliye teeno jagah number same rehta hai. */
@Injectable({ providedIn: 'root' })
export class StateGrants {
  private api = inject(Api);
  private auth = inject(Auth);

  // State ka naam -> ginti. null = load nahi hua, key nahi = abhi aana baaki
  readonly counts = signal<Record<string, number | null>>({});
  // State ka naam -> andaazan funding
  readonly funding = signal<Record<string, number | null>>({});
  readonly loading = signal(false);
  readonly failed = computed(() => Object.values(this.counts()).some((v) => v === null));

  private savedAt = 0;

  /** Jo number abhi nahi hain (ya purane ho gaye) sirf wahi mangata hai. Retry bhi yahi hai. */
  load(): void {
    if (this.loading()) return;
    if (!this.savedAt) this.readCache();
    if (Date.now() - this.savedAt > CACHE_MS) {
      this.counts.set({});
      this.funding.set({});
      this.savedAt = Date.now();
    }

    const names = [ALL_STATES, ...US_STATE_PATHS.map((s) => s.name)].filter(
      (n) => this.counts()[n] == null,
    );
    if (!names.length) return;

    this.counts.update((c) => Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null)));
    this.loading.set(true);

    this.memberId()
      .pipe(
        switchMap((id) =>
          from(names).pipe(
            mergeMap(
              (name) =>
                this.fetch(name, id, 1).pipe(
                  map((r) => ({ name, total: r.item2 as number | null })),
                  catchError((err) => {
                    console.error('State count error:', name || 'All states', err);
                    return of({ name, total: null });
                  }),
                ),
              PARALLEL,
            ),
          ),
        ),
        finalize(() => {
          this.loading.set(false);
          this.saveCache();
        }),
      )
      .subscribe(({ name, total }) => this.counts.update((c) => ({ ...c, [name]: total })));
  }

  /** Ek state ki funding: uski har grant ki apni range jodkar (API exact amount nahi deti) */
  loadFunding(name: string): void {
    const count = this.counts()[name];
    if (count == null || this.funding()[name] != null) return;
    if (count > MAX_LIST) {
      this.setFunding(name, null);
      return;
    }

    this.memberId()
      .pipe(
        switchMap((id) => this.fetch(name, id, Math.max(1, count))),
        map((r) => r.item1.reduce((sum, g) => sum + rangeAmount(g.grantSize ?? ''), 0)),
        catchError((err) => {
          console.error('State funding error:', name || 'All states', err);
          return of(null);
        }),
      )
      .subscribe((v) => this.setFunding(name, v));
  }

  private setFunding(name: string, value: number | null): void {
    this.funding.update((f) => ({ ...f, [name]: value }));
  }

  // Payload bilkul States page jaisa, taaki number bhi wahi aaye
  private fetch(
    name: string,
    memberId: number,
    pageSize: number,
  ): Observable<{ item1: { grantSize?: string }[]; item2: number }> {
    const payload = {
      pageIndex: 1,
      pageSize,
      userIp: '115.247.76.82',
      memberId: String(memberId),
      platform: 'US-DASHBOARD',
      viewType: 'Local',
      states: name ? [name] : [],
      counties: [],
    } as unknown as StateCountyGrantsRequest;

    return this.api.getGrantsByStateCounty(payload).pipe(
      timeout(45_000),
      map((res: any) => {
        const total = Number(res?.result?.item2 ?? NaN);
        if (res?.successCode !== 1 || !Number.isFinite(total)) {
          throw new Error(res?.message || 'Could not load grants');
        }
        return { item1: res.result.item1 ?? [], item2: total };
      }),
    );
  }

  private memberId(): Observable<number> {
    const id = this.auth.getMemberId();
    const key = this.auth.getMemberKey();
    if (id || !key) return of(id);
    return this.api.decryptData(key).pipe(
      map((res) => Number(res?.data) || 0),
      catchError(() => of(0)),
    );
  }

  private readCache(): void {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null');
      if (!c) return;
      this.savedAt = c.at;
      this.counts.set(c.counts);
    } catch {
      // kharab cache: naye numbers aa jayenge
    }
  }

  private saveCache(): void {
    try {
      sessionStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ at: this.savedAt, counts: this.counts() }),
      );
    } catch {
      // storage band / full ho to cache ke bina chalega
    }
  }
}
