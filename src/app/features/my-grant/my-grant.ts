import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { Observable, catchError, map, of, shareReplay, switchMap, throwError } from 'rxjs';

import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Common } from '../../core/common';
import { NotiPopupService } from '../../core/notipopup';

interface FavoriteItem {
  id: string; // Bookmark recordId (e.g. 110), NOT grantIndex.
  grantId: string; // Actual grantIndex (e.g. 53688), used for archive.
  recordType: string;
  urlRecordType: string;
  domain: string;
  title: string;
  url: string; // Slug returned by the API.
  image: string;
}

type SortKey = 'saved' | 'az' | 'za';

// Public S3 thumbnail directory for bookmark images.
// The API sends image: "2026|filename.jpg"; the year is already in this URL.
const IMAGE_BASE_URL: string =
  'https://s3.amazonaws.com/cdn.grantsforusapp/2026/img.USGrants/thumb-600-px/';

@Component({
  selector: 'app-my-grant',
  imports: [FormsModule, CompareButton],
  templateUrl: './my-grant.html',
  styleUrl: './my-grant.scss',
})
export class MyGrant implements OnInit {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly noti = inject(NotiPopupService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly common = inject(Common);
  private readonly destroyRef = inject(DestroyRef);

  readonly sortOptions: { key: SortKey; label: string }[] = [
    { key: 'saved', label: 'Saved order' },
    { key: 'az', label: 'Title A–Z' },
    { key: 'za', label: 'Title Z–A' },
  ];

  items: FavoriteItem[] = [];
  loading = true;
  failed = false;
  errorText = '';
  filter = 'all';
  keyword = '';
  sortKey: SortKey = 'saved';

  private memberId$?: Observable<number>;
  private brokenImages = new Set<string>();
  private archivedIds = new Set<string>();
  private busyIds = new Set<string>();

  ngOnInit(): void {
    this.load();
  }

  /**
   * GetBookmarks expects numeric MemberId=36, not an encrypted cookie key.
   * Same resolution method as the working Funding Alert component:
   * 1. Auth.getMemberId(), if present and valid.
   * 2. Numeric getMemberKey(), if already a numeric ID.
   * 3. Decrypt the encrypted key with the existing API.
   */
  private getNumericMemberId(): Observable<number> {
    if (this.memberId$) return this.memberId$;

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
        map((response: any) => Number(response?.data ?? response?.memberId ?? 0)),
        catchError((error) => {
          console.error('[MyGrant] Could not decrypt member ID:', error);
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

  // New response: { status: 200, successCode: 1, favorites: [...] }.
  // Legacy endpoints may respond { status: 1, ... }.
  private responseOk(response: any): boolean {
    if (response?.successCode != null) {
      return Number(response.successCode) === 1;
    }
    return response?.status === 200 || response?.status === 1;
  }

  private errorMessage(error: any): string {
    if (error?.status === 401) {
      return '401 Unauthorized: Your login session was not accepted. Please sign in again.';
    }
    if (error?.status === 403) {
      return '403 Forbidden: Your account cannot access this data.';
    }
    if (error?.status === 0) {
      return 'Could not contact the server. Check your internet connection, API URL and CORS settings.';
    }
    return error?.message || 'Could not load your saved grants. Please try again.';
  }

  /**
   * silent=true is used after Remove, without hiding the existing list.
   * after(success) is called only after the GET request finishes.
   */
  load(silent = false, after?: (success: boolean) => void): void {
    if (!silent) {
      this.loading = true;
      this.failed = false;
      this.errorText = '';
    }

    this.getNumericMemberId()
      .pipe(
        switchMap((memberId) => {
          if (!memberId) {
            return throwError(
              () => new Error('Member ID not found. Please sign in again.'),
            );
          }
          // GET /Bookmark/GetBookmarks?MemberId=<numeric ID>
          return this.api.getBookmarks(memberId);
        }),
        map((response: any): FavoriteItem[] => {
          if (!this.responseOk(response)) {
            throw new Error(response?.message || 'Bookmarks API reported an error.');
          }
          if (!Array.isArray(response?.favorites)) {
            throw new Error('Unexpected bookmarks response: favorites array is missing.');
          }
          return response.favorites
            .filter((row: any) => row && row.recordId != null)
            .map((row: any) => this.toItem(row));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => {
          this.items = list;
          this.loading = false;
          this.failed = false;
          this.brokenImages.clear();
          if (this.filter !== 'all' && !this.typeNames.includes(this.filter)) {
            this.filter = 'all';
          }
          this.cdr.detectChanges();
          after?.(true);
        },
        error: (error) => {
          console.error('[MyGrant] GetBookmarks failed:', error);
          this.memberId$ = undefined; // Retry resolves fresh account credentials.
          this.loading = false;
          if (!silent) {
            this.failed = true;
            this.errorText = this.errorMessage(error);
          } else {
            this.noti.show('error', this.errorMessage(error), 'Refresh failed');
          }
          this.cdr.detectChanges();
          after?.(false);
        },
      });
  }

  private toItem(row: any): FavoriteItem {
    const type = String(row.recordType ?? '').trim();
    return {
      id: String(row.recordId),
      grantId: String(row.grantIndex ?? ''),
      recordType: type,
      urlRecordType: type.toLowerCase() === 'funding opportunity' ? 'OP' : '',
      domain: '', // Not provided by this API; HTML already hides it.
      title: String(row.title ?? 'Untitled grant').trim(),
      url: String(row.url ?? '').trim(),
      image: this.imageUrl(row.image),
    };
  }

  private imageUrl(value: unknown): string {
    const image = String(value ?? '').trim();
    if (!image) return '';

    // Preserve a complete URL if an API response already provides one.
    if (/^https?:\/\//i.test(image)) return image;

    // "2026|gaKSv...jpg" -> "gaKSv...jpg".
    // Do not append "2026/" again: it is part of IMAGE_BASE_URL.
    const filename = image.split('|').pop()?.trim() ?? '';
    if (!filename) return '';

    return `${IMAGE_BASE_URL}${encodeURIComponent(filename)}`;
  }

  get totalCount(): number {
    return this.items.length;
  }

  get grantCount(): number {
    return this.items.filter((item) => item.urlRecordType === 'OP').length;
  }

  get typeNames(): string[] {
    return [...new Set(this.items.map((item) => item.recordType).filter(Boolean))];
  }

  countOf(type: string): number {
    return this.items.filter((item) => item.recordType === type).length;
  }

  get filtered(): FavoriteItem[] {
    const keyword = this.keyword.trim().toLowerCase();
    const items = this.items.filter((item) => {
      if (this.filter !== 'all' && item.recordType !== this.filter) return false;
      return !keyword || `${item.title} ${item.recordType}`.toLowerCase().includes(keyword);
    });
    if (this.sortKey === 'az') return [...items].sort((a, b) => a.title.localeCompare(b.title));
    if (this.sortKey === 'za') return [...items].sort((a, b) => b.title.localeCompare(a.title));
    return items; // Keep the order given by the API (no savedAt field supplied).
  }

  isBroken(item: FavoriteItem): boolean {
    return this.brokenImages.has(item.id);
  }

  markBroken(item: FavoriteItem): void {
    this.brokenImages.add(item.id);
  }

  setFilter(type: string): void {
    this.filter = type;
  }

  showAll(): void {
    this.filter = 'all';
    this.keyword = '';
  }

  viewGrant(item: FavoriteItem): void {
    const slug = item.url.split('/').filter(Boolean).pop() ?? '';
    if (item.urlRecordType === 'OP' && slug) {
      void this.router.navigate(['/grant', slug]);
    } else {
      this.noti.show('info', `${item.recordType} cannot be opened from here yet.`, 'Not available');
    }
  }

  isBusy(item: FavoriteItem): boolean {
    return this.busyIds.has(item.id);
  }

  /**
   * Remove ke baad list dobara load hoti hai. Grant list se sach me hate tabhi success dikhao.
   */
  remove(item: FavoriteItem): void {
    if (this.isBusy(item)) return;
    this.busyIds.add(item.id);

    this.getNumericMemberId()
      .pipe(
        switchMap((memberId) =>
          this.api.removeBookmark({
            bookmarkId: Number(item.id),
            referenceId: Number(item.grantId) || 0,
            memberId,
            recordType: item.recordType,
          }),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response: any) => {
          this.load(true, (refreshed) => {
            this.busyIds.delete(item.id);
            if (!refreshed) {
              this.noti.show('error', 'Could not verify the updated list.', 'Remove not confirmed');
            } else if (!this.items.some((entry) => entry.id === item.id)) {
              this.archivedIds.delete(item.id);
              this.noti.show('success', 'Removed successfully');
            } else {
              this.noti.show('error', response?.message || 'The item is still saved.', 'Remove failed');
            }
            this.cdr.detectChanges();
          });
        },
        error: (error: any) => {
          this.busyIds.delete(item.id);
          this.noti.show(
            'error',
            error?.status ? `The server returned HTTP ${error.status}.` : 'Please try again.',
            'Remove failed',
          );
          this.cdr.detectChanges();
        },
      });
  }

  isArchived(item: FavoriteItem): boolean {
    return this.archivedIds.has(item.id);
  }

  /** Keeps existing archive endpoints and payloads; their contracts were not supplied. */
  toggleArchive(item: FavoriteItem): void {
    if (this.isBusy(item)) return;
    const memberIndex = this.auth.getMemberKey();
    const refIndex = this.common.encryptData1(item.grantId);
    if (!memberIndex || !refIndex) {
      this.noti.show('error', 'Could not prepare the request. Please sign in again.', 'Archive failed');
      return;
    }

    const wasArchived = this.isArchived(item);
    const refType = item.urlRecordType || 'OP';
    const request$ = wasArchived
      ? this.api.deleteArchive({ memberIndex, refIndex, refType })
      : this.api.addOrUpdateArchive({
          memberIndex,
          recordIndex: '',
          refIndex,
          refType,
          recIPAddress: '',
        });

    this.busyIds.add(item.id);
    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response: any) => {
        this.busyIds.delete(item.id);
        if (this.responseOk(response)) {
          if (wasArchived) this.archivedIds.delete(item.id);
          else this.archivedIds.add(item.id);
          this.noti.show(
            'success',
            response?.message || 'Archive updated.',
            wasArchived ? 'Removed from archive' : 'Archived',
          );
        } else {
          this.noti.show('error', response?.message || 'Please try again.', 'Archive failed');
        }
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.busyIds.delete(item.id);
        this.noti.show('error', this.errorMessage(error), 'Archive failed');
        this.cdr.detectChanges();
      },
    });
  }

  browse(): void {
    void this.router.navigateByUrl('/latest');
  }
}
