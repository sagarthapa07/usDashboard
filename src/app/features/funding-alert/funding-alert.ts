import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnInit, inject } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  forkJoin,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs';
import {
  FundingAlertFrequency,
  FundingAlertPageText,
  FundingAlertPickerConfig,
} from '../../../datatype';
import { FA_MAX, FA_PAGE_TEXT, FA_PICKERS, MOCK_FA_SETTINGS } from '../../core/mock-data';
import { Api } from '../../core/api';
import { NotiPopupService, NotiType } from '../../core/notipopup';
import { Auth } from '../../core/auth';

interface PickerState {
  cfg: FundingAlertPickerConfig;
  all: string[];
  view: string[]; // search ke baad dikhne wali list (pehle se bani hui)
  saved: string[];
  draft: string[];
  query: string;
  loading: boolean;
}

interface ListCache {
  names: string[];
  ids: Map<string, number>;
}

type Key = 'states' | 'areas';

@Component({
  selector: 'app-funding-alert',
  imports: [CommonModule],
  templateUrl: './funding-alert.html',
  styleUrl: './funding-alert.scss',
})
export class FundingAlert implements OnInit {
  private api = inject(Api);
  private cdr = inject(ChangeDetectorRef);
  private noti = inject(NotiPopupService);
  private auth = inject(Auth);

  // Lists page dobara khulne par API dobara na chalein
  private static statesCache: ListCache | null = null;
  private static areasCache: ListCache | null = null;

  readonly text: FundingAlertPageText = FA_PAGE_TEXT;
  readonly max = FA_MAX;
  sections: PickerState[] = [];
  frequency: FundingAlertFrequency = 'Daily';
  savedFrequency: FundingAlertFrequency = 'Daily';
  tipOpen = false;
  saving = false;

  // name -> id (save ke time payload me id chahiye)
  private idMap: Record<Key, Map<string, number>> = {
    states: new Map<string, number>(),
    areas: new Map<string, number>(),
  };

  // PURANA: Plain number memberId (cookie se, jaise 36). GET aur POST dono isi se chalte the.
  // private get memberId(): number {
  //   return this.auth.getMemberId();
  // }

  // NAYA: Save (POST) me encrypted key jati hai, jaise "q4kvSpcHhvH7Ldy5EfUsZA||"
  // NOTE: method ka naam apne Auth service ke hisaab se check kar lena
  private get memberKey(): string {
    return this.auth.getMemberKey();
  }

  // NAYA: encrypted key ko decrypt karke number id (jaise 139118) banata hai.
  // shareReplay se decrypt API sirf ek baar chalti hai (states aur areas dono share karte hain).
  private memberId$?: Observable<number>;

  private getNumericMemberId(): Observable<number> {
    if (this.memberId$) return this.memberId$;

    const memberKey = this.memberKey;
    this.memberId$ = (
      memberKey ? this.api.decryptData(memberKey).pipe(map((r) => Number(r?.data) || 0)) : of(0)
    ).pipe(
      catchError(() => of(0)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.memberId$;
  }

  /* ---------- Notification ---------- */
  private notify(type: NotiType, title: string, message: string): void {
    this.noti.show(type, title, message);
  }

  ngOnInit(): void {
    const f = MOCK_FA_SETTINGS.frequency; // Baad me: frequency ki API se
    this.frequency = f;
    this.savedFrequency = f;

    // Cards turant dikh jayen (loading ke saath), data baad me bharega
    this.sections = FA_PICKERS.map((cfg) => ({
      cfg,
      all: [],
      view: [],
      saved: [],
      draft: [],
      query: '',
      loading: true,
    }));

    this.loadSection('states');
    this.loadSection('areas');
  }

  /* ---------- Parsing helpers ---------- */
  // Response me pehla array utha leta hai (countries / fundingStates / fundingIssues ...)
  private toList(res: any): any[] {
    if (Array.isArray(res)) return res;
    return (Object.values(res ?? {}).find((v) => Array.isArray(v)) as any[]) ?? [];
  }

  // Item me se id aur name nikalta hai (id / state, id / issue ...)
  private parseItem(x: any, hint: string): { id: number; name: string } | null {
    if (!x || typeof x !== 'object') return null;
    const keys = Object.keys(x);
    const idKey = keys.find((k) => /id$/i.test(k));
    const nameKey = keys.find((k) => /name$/i.test(k) || k.toLowerCase() === hint);
    if (!idKey || !nameKey) return null;

    const id = Number(x[idKey]);
    const name = String(x[nameKey] ?? '').trim();
    if (!name || Number.isNaN(id)) return null;
    return { id, name };
  }

  private parseList(res: any, hint: string): ListCache {
    const ids = new Map<string, number>();
    const names: string[] = [];
    for (const x of this.toList(res)) {
      const item = this.parseItem(x, hint);
      if (!item || ids.has(item.name)) continue;
      ids.set(item.name, item.id);
      names.push(item.name);
    }
    return { names, ids };
  }

  /* ---------- Per-card config ---------- */
  private listReq(key: Key): Observable<any> {
    return key === 'states' ? this.api.getStates() : this.api.getIssues();
  }

  // PURANA
  // private savedReq(key: Key): Observable<any> {
  //   const id = this.memberId;
  //   if (!id) return of(null);
  //   return key === 'states' ? this.api.getAlertStates(id) : this.api.getAlertAreas(id);
  // }

  // NAYA: Member ke saved states / areas (id nahi mili to kuch select nahi dikhega)
  private savedReq(key: Key): Observable<any> {
    return this.getNumericMemberId().pipe(
      switchMap((id) => {
        if (!id) return of(null);
        return key === 'states' ? this.api.getAlertStates(id) : this.api.getAlertAreas(id);
      }),
    );
  }

  // Server ke response se sirf naam nikaalta hai
  private parseSaved(res: any, hint: string): string[] {
    return this.toList(res)
      .map((x) => this.parseItem(x, hint)?.name)
      .filter((n): n is string => !!n);
  }

  private hint(key: Key): 'state' | 'issue' {
    return key === 'states' ? 'state' : 'issue';
  }

  private getCache(key: Key): ListCache | null {
    return key === 'states' ? FundingAlert.statesCache : FundingAlert.areasCache;
  }

  private setCache(key: Key, c: ListCache): void {
    if (key === 'states') FundingAlert.statesCache = c;
    else FundingAlert.areasCache = c;
  }

  /* ---------- Load (har card alag, jo pehle aaye wo pehle dikhe) ---------- */
  private loadSection(key: Key): void {
    const cached = this.getCache(key);

    const list$: Observable<ListCache> = cached
      ? of(cached)
      : this.listReq(key).pipe(
          map((res) => this.parseList(res, this.hint(key))),
          tap((c) => c.names.length && this.setCache(key, c)),
        );

    // Saved wali API fail ho jaye to bhi list dikhni chahiye (bas kuch selected nahi hoga)
    const saved$ = this.savedReq(key).pipe(
      map((res) => this.parseSaved(res, this.hint(key))),
      catchError(() => of([] as string[])),
    );

    forkJoin([list$, saved$]).subscribe({
      next: ([c, saved]) => this.fill(key, c, saved),
      error: () => {
        const sec = this.section(key);
        if (sec) sec.loading = false;
        this.notify('error', 'Load failed', `Could not load ${key}. Please refresh the page.`);
        this.cdr.detectChanges();
      },
    });
  }

  private fill(key: Key, c: ListCache, savedNames: string[]): void {
    const sec = this.section(key);
    if (!sec) return;

    // Debug ke liye (tick na aaye to console dekho, kaam hone ke baad hata dena)
    // console.log(key, 'saved from API:', savedNames, 'list has:', c.names.length);

    this.idMap[key] = c.ids;
    sec.all = c.names;
    sec.view = c.names;
    sec.loading = false;

    // Jo member ne pehle select kiya tha wo tick dikhao
    const saved = savedNames.filter((v) => c.ids.has(v)).slice(0, FA_MAX);
    sec.saved = saved;
    sec.draft = [...saved];
    this.cdr.detectChanges();
  }

  /* ---------- Getters ---------- */
  get statesCount(): number {
    return this.section('states')?.draft.length ?? 0;
  }

  get areasCount(): number {
    return this.section('areas')?.draft.length ?? 0;
  }

  get dirty(): boolean {
    if (this.frequency !== this.savedFrequency) return true;
    return this.sections.some(
      (s) => [...s.draft].sort().join('|') !== [...s.saved].sort().join('|'),
    );
  }

  /* ---------- Picker helpers ---------- */
  private section(key: string): PickerState | undefined {
    return this.sections.find((s) => s.cfg.key === key);
  }

  trackByKey = (_: number, s: PickerState) => s.cfg.key;
  trackByName = (_: number, v: string) => v;

  onSearch(s: PickerState, e: Event): void {
    s.query = (e.target as HTMLInputElement).value;
    const q = s.query.trim().toLowerCase();
    s.view = q ? s.all.filter((x) => x.toLowerCase().includes(q)) : s.all;
  }

  isSelected(s: PickerState, v: string): boolean {
    return s.draft.includes(v);
  }

  isFull(s: PickerState): boolean {
    return s.draft.length >= this.max;
  }

  isNew(s: PickerState, v: string): boolean {
    return !s.saved.includes(v);
  }

  /* ---------- Single checkbox / chip remove ---------- */
  toggle(s: PickerState, v: string, e?: Event): void {
    const i = s.draft.indexOf(v);

    if (i >= 0) {
      s.draft.splice(i, 1);
      return;
    }

    if (this.isFull(s)) {
      if (e) (e.target as HTMLInputElement).checked = false; // checkbox wapas uncheck
      this.notify(
        'warning',
        'Limit reached',
        `You can select only ${this.max} ${s.cfg.noun}. Remove one to add another.`,
      );
      return;
    }

    s.draft.push(v);
  }

  /* ---------- Select All ---------- */
  private selectedInList(s: PickerState, list: string[]): number {
    return list.filter((v) => s.draft.includes(v)).length;
  }

  allChecked(s: PickerState, list: string[]): boolean {
    if (!list.length) return false;
    return this.selectedInList(s, list) >= Math.min(list.length, this.max);
  }

  someChecked(s: PickerState, list: string[]): boolean {
    return this.selectedInList(s, list) > 0 && !this.allChecked(s, list);
  }

  toggleAll(s: PickerState, list: string[], e: Event): void {
    if (this.allChecked(s, list)) {
      s.draft = s.draft.filter((v) => !list.includes(v));
      return;
    }

    let skipped = false;
    for (const v of list) {
      if (s.draft.includes(v)) continue;
      if (this.isFull(s)) {
        skipped = true;
        break;
      }
      s.draft.push(v);
    }

    if (skipped) {
      this.notify(
        'warning',
        'Limit reached',
        `Only ${this.max} ${s.cfg.noun} can be selected, so the first ${this.max} were picked.`,
      );
    }
    (e.target as HTMLInputElement).checked = this.allChecked(s, list);
  }

  clearAll(s: PickerState): void {
    s.draft = [];
  }

  /* ---------- Save / Discard ---------- */
  save(): void {
    if (this.saving) return;

    const st = this.section('states');
    const ar = this.section('areas');
    if (!st || !ar) return;

    // PURANA: number memberId
    // const memberId = this.memberId;
    // if (!memberId) {
    //   this.notify('error', 'Save failed', 'Could not find your account. Please sign in again.');
    //   return;
    // }

    // NAYA: encrypted member key
    const memberKey = this.memberKey;
    if (!memberKey) {
      this.notify('error', 'Save failed', 'Could not find your account. Please sign in again.');
      return;
    }

    // Har baar jo abhi selected hai wahi poora jata hai (remove ki alag API nahi hai)
    const focusStates = st.draft.map((name) => ({
      id: this.idMap['states'].get(name) as number,
      state: name,
    }));
    const focusIssues = ar.draft.map((name) => ({
      id: this.idMap['areas'].get(name) as number,
      issue: name,
    }));

    // PURANA
    // const base = { memberId: String(memberId), clientIP: '' };

    // NAYA
    const base = { memberId: memberKey, ClientIP: '' };

    this.saving = true;

    // PURANA
    // forkJoin([
    //   this.api.addAlertStates({ ...base, focusIssues: [], focusStates }),
    //   this.api.addAlertAreas({ ...base, focusIssues, focusStates: [] }),
    // ])

    // NAYA
    forkJoin([
      // States: focusIssues khali
      this.api.addAlertStates({ ...base, focusIssues: [], focusStates }),
      // Areas: focusStates khali, focusCountries khali
      this.api.addAlertAreas({ ...base, focusCountries: [], focusIssues, focusStates: [] }),
    ])
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: ([statesRes, areasRes]) => {
          // PURANA
          // if (statesRes?.successCode === 1 && areasRes?.successCode === 1) { ... }

          // NAYA: naye APIs me status aata hai, purane me successCode tha. Dono chalenge.
          const ok = (r: any) => r?.status === 1 || r?.successCode === 1;

          if (ok(statesRes) && ok(areasRes)) {
            this.savedFrequency = this.frequency; // frequency ki API abhi nahi hai
            this.sections.forEach((s) => (s.saved = [...s.draft])); // draft hi ab saved hai
            this.notify('success', 'Saved', this.text.savedToast);
          } else {
            const failed = !ok(statesRes) ? statesRes : areasRes;
            this.notify(
              'error',
              'Save failed',
              failed?.message || 'Could not save changes. Please try again.',
            );
          }
        },
        error: () =>
          this.notify('error', 'Save failed', 'Could not save changes. Please try again.'),
      });
  }

  discard(): void {
    this.sections.forEach((s) => (s.draft = [...s.saved]));
    this.frequency = this.savedFrequency;
  }

  /* ---------- Tooltip ---------- */
  toggleTip(e: Event): void {
    e.stopPropagation();
    this.tipOpen = !this.tipOpen;
  }

  @HostListener('document:click')
  closeTip(): void {
    this.tipOpen = false;
  }

  /* ---------- Tutorial ---------- */
  openTutorial(): void {
    if (this.text.tutorialUrl) window.open(this.text.tutorialUrl, '_blank');
  }
}