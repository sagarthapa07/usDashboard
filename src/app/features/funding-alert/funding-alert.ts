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

type Key = 'states' | 'areas';

interface AlertItem {
  id: number;
  name: string;
}

interface PickerState {
  cfg: FundingAlertPickerConfig;
  all: string[];
  view: string[];
  saved: string[];
  draft: string[];
  query: string;
  loading: boolean;
  loadError: boolean;
  authError: boolean;
  savedLoadFailed: boolean;
}

interface LoadResult {
  items: AlertItem[];
  failed: boolean;
  unauthorized: boolean;
}

interface SaveResult {
  key: Key;
  ok: boolean;
  message: string;
}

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

  // Only master lists are shared between visits. Saved selections always load per member.
  private static statesCache: AlertItem[] | null = null;
  private static areasCache: AlertItem[] | null = null;

  readonly text: FundingAlertPageText = FA_PAGE_TEXT;
  readonly max = FA_MAX;
  sections: PickerState[] = [];
  frequency: FundingAlertFrequency = 'Daily';
  savedFrequency: FundingAlertFrequency = 'Daily';
  tipOpen = false;
  saving = false;

  private idMap: Record<Key, Map<string, number>> = {
    states: new Map<string, number>(),
    areas: new Map<string, number>(),
  };

  private memberId$?: Observable<number>;

  // Alert endpoints expect the NUMBER member ID (e.g. 36), not the encrypted member key.
  // Prefer Auth's numeric ID; decrypt the key only if Auth does not have one.
  private getNumericMemberId(): Observable<number> {
    if (this.memberId$) return this.memberId$;

    // Optional lookup keeps this compatible with Auth versions without getMemberId().
    const numericAuth = this.auth as Auth & { getMemberId?: () => number | string };
    const direct = Number(numericAuth.getMemberId?.() ?? 0);
    const key = this.auth.getMemberKey();

    let source$: Observable<number>;
    if (Number.isSafeInteger(direct) && direct > 0) {
      source$ = of(direct);
    } else if (key && /^\d+$/.test(key)) {
      source$ = of(Number(key));
    } else if (key) {
      source$ = this.api.decryptData(key).pipe(
        map((res) => Number(res?.data ?? res?.memberId ?? 0)),
        catchError((error) => {
          console.error('[FundingAlert] Member ID decrypt failed:', error);
          return of(0);
        }),
      );
    } else {
      source$ = of(0);
    }

    this.memberId$ = source$.pipe(
      map((id) => (Number.isSafeInteger(id) && id > 0 ? id : 0)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.memberId$;
  }

  private notify(type: NotiType, title: string, message: string): void {
    this.noti.show(type, title, message);
  }

  ngOnInit(): void {
    this.frequency = MOCK_FA_SETTINGS.frequency;
    this.savedFrequency = this.frequency;

    this.sections = FA_PICKERS.map((cfg) => ({
      cfg,
      all: [],
      view: [],
      saved: [],
      draft: [],
      query: '',
      loading: true,
      loadError: false,
      authError: false,
      savedLoadFailed: false,
    }));

    this.loadSection('states');
    this.loadSection('areas');
  }

  // Lookup a field regardless of casing (id, Id, stateID, countryname, etc.).
  private field(obj: Record<string, any>, aliases: string[]): any {
    const keys = Object.keys(obj);
    for (const alias of aliases) {
      const found = keys.find((key) => key.toLowerCase() === alias.toLowerCase());
      if (found !== undefined) return obj[found];
    }
    return undefined;
  }

  // The master and saved endpoints use DIFFERENT response keys.
  private responseItems(res: any, key: Key, saved: boolean): any[] {
    const candidates = saved
      ? key === 'states'
        ? ['focusStates', 'fundingStates', 'states']
        : ['focusAreas', 'focusIssues', 'fundingIssues', 'issues']
      : key === 'states'
        ? ['countries', 'countryStates', 'states', 'fundingStates', 'focusStates']
        : ['fundingIssues', 'issues', 'usGrantIssues', 'issueList', 'focusAreas', 'focusIssues'];

    const sources = [res, res?.data, res?.result];
    for (const source of sources) {
      if (Array.isArray(source)) return source;
      if (!source || typeof source !== 'object') continue;

      for (const candidate of candidates) {
        const value = this.field(source, [candidate]);
        if (Array.isArray(value)) return value;
      }

      // Fallback for an unrecognized single-array wrapper.
      const arrays = Object.values(source).filter(Array.isArray) as any[][];
      if (arrays.length) return arrays.find((array) => array.length > 0) ?? arrays[0];
    }
    return [];
  }

  private parseItem(row: any, key: Key): AlertItem | null {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;

    const namedId = this.field(row, [
      'id',
      key === 'states' ? 'stateId' : 'issueId',
      'countryid',
      'countryId',
      'value',
    ]);
    const genericIdKey = Object.keys(row).find((name) => /id$/i.test(name));
    const idValue = namedId ?? (genericIdKey ? row[genericIdKey] : undefined);
    const nameValue = this.field(
      row,
      key === 'states'
        ? ['state', 'stateName', 'countryname', 'countryName', 'name']
        : ['issue', 'issueName', 'issueTitle', 'fundingIssue', 'fundingIssueName', 'name', 'title'],
    );

    const id = Number(idValue);
    const name = String(nameValue ?? '').trim();
    if (!Number.isSafeInteger(id) || id <= 0 || !name) return null;
    return { id, name };
  }

  private parseList(res: any, key: Key, saved: boolean): AlertItem[] {
    const byId = new Set<number>();
    const byName = new Set<string>();
    const items: AlertItem[] = [];

    for (const raw of this.responseItems(res, key, saved)) {
      const item = this.parseItem(raw, key);
      if (!item || byId.has(item.id) || byName.has(item.name.toLowerCase())) continue;
      items.push(item);
      byId.add(item.id);
      byName.add(item.name.toLowerCase());
    }
    return items;
  }

  private listReq(key: Key): Observable<any> {
    // These MUST be the full catalogs; GetAlertStates/GetAlertAreas only contain saved items.
    return key === 'states' ? this.api.getStates() : this.api.getIssues();
  }

  private savedReq(key: Key): Observable<any> {
    return this.getNumericMemberId().pipe(
      switchMap((memberId) => {
        if (!memberId) return of(null);
        return key === 'states'
          ? this.api.getAlertStates(memberId)
          : this.api.getAlertAreas(memberId);
      }),
    );
  }

  private getCache(key: Key): AlertItem[] | null {
    return key === 'states' ? FundingAlert.statesCache : FundingAlert.areasCache;
  }

  private setCache(key: Key, items: AlertItem[]): void {
    if (key === 'states') FundingAlert.statesCache = items;
    else FundingAlert.areasCache = items;
  }

  private loadSection(key: Key): void {
    const section = this.section(key);
    if (!section) return;
    section.loading = true;
    section.loadError = false;
    section.authError = false;
    section.savedLoadFailed = false;
    const cached = this.getCache(key);

    const master$: Observable<LoadResult> = cached
      ? of({ items: cached, failed: false, unauthorized: false })
      : this.listReq(key).pipe(
          map((res): LoadResult => {
            const items = this.parseList(res, key, false);
            if (!items.length) {
              console.warn(`[FundingAlert] ${key} master list has no usable items`, res);
            }
            return { items, failed: !items.length, unauthorized: false };
          }),
          tap((result) => {
            if (result.items.length) this.setCache(key, result.items);
          }),
          catchError((error) => {
            console.error(`[FundingAlert] ${key} master API failed:`, error);
            return of({ items: [], failed: true, unauthorized: error?.status === 401 });
          }),
        );

    const selected$: Observable<LoadResult> = this.savedReq(key).pipe(
      map(
        (res): LoadResult => ({
          items: this.parseList(res, key, true),
          failed: false,
          unauthorized: false,
        }),
      ),
      catchError((error) => {
        console.error(`[FundingAlert] ${key} saved API failed:`, error);
        return of({ items: [], failed: true, unauthorized: error?.status === 401 });
      }),
    );

    forkJoin({ master: master$, selected: selected$ }).subscribe({
      next: ({ master, selected }) => this.fill(key, master, selected),
      error: (error) => {
        console.error(`[FundingAlert] ${key} unexpected load error:`, error);
        section.loading = false;
        section.loadError = true;
        section.savedLoadFailed = true;
        this.cdr.detectChanges();
      },
    });
  }

  private fill(key: Key, master: LoadResult, selected: LoadResult): void {
    const section = this.section(key);
    if (!section) return;

    const items = [...master.items];
    const nameById = new Map(items.map((item) => [item.id, item.name]));
    const seenNames = new Set(items.map((item) => item.name.toLowerCase()));
    const selectedNames: string[] = [];

    for (const saved of selected.items) {
      const displayName = nameById.get(saved.id) ?? saved.name;
      if (!seenNames.has(displayName.toLowerCase())) {
        items.push({ id: saved.id, name: displayName });
        seenNames.add(displayName.toLowerCase());
      }
      selectedNames.push(displayName);
    }

    this.idMap[key] = new Map(items.map((item) => [item.name, item.id]));
    section.all = items.map((item) => item.name);
    section.saved = [...new Set(selectedNames)].slice(0, this.max);
    section.draft = [...section.saved];
    section.loading = false;
    section.loadError = master.failed || selected.failed;
    section.authError = master.unauthorized || selected.unauthorized;
    section.savedLoadFailed = selected.failed;
    this.applySearch(section);
    this.cdr.detectChanges();
  }

  get hasAuthorizationError(): boolean {
    return this.sections.some((s) => s.authError);
  }

  get cannotSave(): boolean {
    return this.saving || this.sections.some((s) => s.loading || s.savedLoadFailed || s.authError);
  }

  retryLoad(): void {
    // Re-read login state when user has authenticated again.
    this.memberId$ = undefined;
    this.loadSection('states');
    this.loadSection('areas');
  }

  get statesCount(): number {
    return this.section('states')?.draft.length ?? 0;
  }

  get areasCount(): number {
    return this.section('areas')?.draft.length ?? 0;
  }

  private isChanged(section: PickerState): boolean {
    return [...section.draft].sort().join('|') !== [...section.saved].sort().join('|');
  }

  get dirty(): boolean {
    return this.sections.some((section) => this.isChanged(section));
  }

  private section(key: string): PickerState | undefined {
    return this.sections.find((section) => section.cfg.key === key);
  }

  trackByKey = (_: number, section: PickerState) => section.cfg.key;
  trackByName = (_: number, name: string) => name;

  private applySearch(section: PickerState): void {
    const query = section.query.trim().toLowerCase();
    section.view = query
      ? section.all.filter((name) => name.toLowerCase().includes(query))
      : [...section.all];
  }

  onSearch(section: PickerState, event: Event): void {
    section.query = (event.target as HTMLInputElement).value;
    this.applySearch(section);
  }

  isSelected(section: PickerState, name: string): boolean {
    return section.draft.includes(name);
  }

  isFull(section: PickerState): boolean {
    return section.draft.length >= this.max;
  }

  isNew(section: PickerState, name: string): boolean {
    return !section.saved.includes(name);
  }

  toggle(section: PickerState, name: string, event?: Event): void {
    const index = section.draft.indexOf(name);
    if (index >= 0) {
      section.draft.splice(index, 1);
      return;
    }
    if (this.isFull(section)) {
      if (event) (event.target as HTMLInputElement).checked = false;
      this.notify(
        'warning',
        'Limit reached',
        `You can select only ${this.max} ${section.cfg.noun}. Remove one to add another.`,
      );
      return;
    }
    section.draft.push(name);
  }

  private selectedInList(section: PickerState, list: string[]): number {
    return list.filter((name) => section.draft.includes(name)).length;
  }

  allChecked(section: PickerState, list: string[]): boolean {
    return !!list.length && this.selectedInList(section, list) >= Math.min(list.length, this.max);
  }

  someChecked(section: PickerState, list: string[]): boolean {
    return this.selectedInList(section, list) > 0 && !this.allChecked(section, list);
  }

  toggleAll(section: PickerState, list: string[], event: Event): void {
    if (this.allChecked(section, list)) {
      section.draft = section.draft.filter((name) => !list.includes(name));
      return;
    }
    let skipped = false;
    for (const name of list) {
      if (section.draft.includes(name)) continue;
      if (this.isFull(section)) {
        skipped = true;
        break;
      }
      section.draft.push(name);
    }
    if (skipped) {
      this.notify(
        'warning',
        'Limit reached',
        `You can select only ${this.max} ${section.cfg.noun}.`,
      );
    }
    (event.target as HTMLInputElement).checked = this.allChecked(section, list);
  }

  clearAll(section: PickerState): void {
    section.draft = [];
  }

  private readSaveResponse(key: Key, response: any): SaveResult {
    const ok =
      response?.successCode === 1 ||
      (response?.successCode == null && (response?.status === 1 || response?.status === 200));
    return { key, ok, message: String(response?.message ?? '') };
  }

  private saveRequest(key: Key, request$: Observable<any>): Observable<SaveResult> {
    return request$.pipe(
      map((response) => this.readSaveResponse(key, response)),
      catchError((error) => {
        console.error(`[FundingAlert] ${key} save failed:`, error);
        return of({
          key,
          ok: false,
          message:
            error?.status === 401
              ? '401 Unauthorized: sign in and verify API credentials.'
              : String(error?.error?.message ?? error?.message ?? 'Request failed'),
        });
      }),
    );
  }

  save(): void {
    if (this.saving) return;

    const states = this.section('states');
    const areas = this.section('areas');
    if (!states || !areas) return;
    if (this.cannotSave) {
      this.notify(
        'error',
        'Cannot save',
        'Please sign in and retry loading the saved alerts first.',
      );
      return;
    }

    const changedStates = this.isChanged(states);
    const changedAreas = this.isChanged(areas);
    if (!changedStates && !changedAreas) return;

    const focusStates = states.draft.map((name) => ({
      id: this.idMap.states.get(name),
      state: name,
    }));
    const focusIssues = areas.draft.map((name) => ({
      id: this.idMap.areas.get(name),
      issue: name,
    }));

    if (
      focusStates.some((item) => item.id === undefined) ||
      focusIssues.some((item) => item.id === undefined)
    ) {
      this.notify('error', 'Save failed', 'Some selections have missing IDs. Refresh the page.');
      return;
    }

    this.saving = true;
    this.getNumericMemberId()
      .pipe(
        switchMap((memberId): Observable<SaveResult[] | null> => {
          if (!memberId) {
            this.notify('error', 'Save failed', 'Could not find your member ID. Sign in again.');
            return of(null);
          }

          const base = { memberId: String(memberId), clientIP: '' };
          const requests: Observable<SaveResult>[] = [];

          if (changedStates) {
            requests.push(
              this.saveRequest(
                'states',
                this.api.addAlertStates({
                  ...base,
                  focusStates: focusStates as { id: number; state: string }[],
                  focusIssues: [],
                }),
              ),
            );
          }

          if (changedAreas) {
            requests.push(
              this.saveRequest(
                'areas',
                this.api.addAlertAreas({
                  ...base,
                  focusStates: [],
                  focusIssues: focusIssues as { id: number; issue: string }[],
                }),
              ),
            );
          }
          return forkJoin(requests);
        }),
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (results) => {
          if (!results) return;

          for (const result of results) {
            if (!result.ok) continue;
            const section = this.section(result.key);
            if (section) section.saved = [...section.draft];
          }

          const failures = results.filter((result) => !result.ok);
          if (failures.length === 0) {
            this.notify('success', 'Saved', this.text.savedToast);
          } else {
            this.notify(
              'error',
              'Save failed',
              failures
                .map((result) => `${result.key}: ${result.message || 'Unable to save'}`)
                .join('; '),
            );
          }
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('[FundingAlert] Save failed:', error);
          this.notify('error', 'Save failed', 'Could not save changes. Please try again.');
        },
      });
  }

  discard(): void {
    this.sections.forEach((section) => (section.draft = [...section.saved]));
    this.frequency = this.savedFrequency;
  }

  toggleTip(event: Event): void {
    event.stopPropagation();
    this.tipOpen = !this.tipOpen;
  }

  @HostListener('document:click')
  closeTip(): void {
    this.tipOpen = false;
  }

  openTutorial(): void {
    if (this.text.tutorialUrl) window.open(this.text.tutorialUrl, '_blank');
  }
}
