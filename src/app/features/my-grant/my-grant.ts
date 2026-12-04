import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Common } from '../../core/common';
import { NotiPopupService } from '../../core/notipopup';

// Page par dikhne wala ek saved item (API ke item se banta hai, normalize hoke)
interface FavoriteItem {
  id: string; // list me unique key + remove ke liye (API ka recordId)
  grantId: string; // grant ki asli id (API ka grantIndex), archive ke liye
  recordType: string; // jaise "Funding opportunity"
  urlRecordType: string; // jaise "OP"
  domain: string; // ab API nahi deti (khali), template me hide ho jata hai
  title: string;
  url: string; // slug, jaise "WCA-Foundation-Project-Investment-Grants-2027-Minnesota"
  image: string; // poora image link ('' = icon dikhega)
}

type SortKey = 'saved' | 'az' | 'za';

// API image deti hai "2026|gaKSv...jpg" (poora link nahi).
// Image ka base URL yaha daalo, jaise 'https://example.com/images/'.
// Khali rakhoge to image ki jagah icon dikhega.
const IMAGE_BASE = '';

@Component({
  selector: 'app-my-grant',
  imports: [FormsModule],
  templateUrl: './my-grant.html',
  styleUrl: './my-grant.scss',
})
export class MyGrant implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  private noti = inject(NotiPopupService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private common = inject(Common);

  readonly sortOptions: { key: SortKey; label: string }[] = [
    { key: 'saved', label: 'Saved order' },
    { key: 'az', label: 'Title A–Z' },
    { key: 'za', label: 'Title Z–A' },
  ];

  items: FavoriteItem[] = [];
  loading = true;
  failed = false;
  errorText = '';

  filter = 'all'; // 'all' ya koi recordType
  keyword = '';
  sortKey: SortKey = 'saved';

  // Jin images ka link toot gaya unki jagah icon dikhate hain
  private brokenImages = new Set<string>();

  // Archive kiye hue items (is page par archive karne ke baad) aur jin par API chal rahi hai
  private archivedIds = new Set<string>();
  private busyIds = new Set<string>();

  ngOnInit(): void {
    this.load();
  }

  /* ---------- Load ---------- */
  // API: POST Bookmark/GetBookmarks  body: { MemberId: "q4kvSp...||" } (encrypted member key)
  // silent = true: loading spinner dikhaye bina list chupchap refresh (remove ke baad)
  // after: refresh khatam hone ke baad chalne wala function (success ho ya fail)
  load(silent = false, after?: () => void): void {
    const memberKey = this.auth.getMemberKey(); // cookie wala encrypted member key

    if (!memberKey) {
      this.loading = false;
      this.failed = true;
      this.errorText = 'Member not found. Please log in again.';
      return;
    }

    if (!silent) {
      this.loading = true;
      this.failed = false;
    }

    this.api.getBookmarks(memberKey).subscribe({
      next: (res) => {
        this.loading = false;

        // Is API me "status", us API me "successCode": dono chalenge
        if (res?.status === 1 || res?.successCode === 1) {
          const list: any[] = Array.isArray(res.favorites) ? res.favorites : [];
          this.items = list.map((x) => this.toItem(x));
          this.failed = false;
        } else if (!silent) {
          this.items = [];
          this.failed = true;
          this.errorText = res?.message || 'Could not load your saved grants.';
        }
        this.cdr.detectChanges(); // screen refresh
        after?.();
      },
      error: () => {
        this.loading = false;

        if (!silent) {
          this.failed = true;
          this.errorText = 'Could not load your saved grants. Please try again.';
        }
        this.noti.show('error', 'Load failed', 'Could not load your saved grants. Please try again.');
        this.cdr.detectChanges(); // screen refresh
        after?.();
      },
    });
  }

  // API ka item -> page ka item
  private toItem(x: any): FavoriteItem {
    const type = String(x?.recordType ?? '').trim();
    return {
      id: String(x?.recordId ?? ''),
      grantId: String(x?.grantIndex ?? ''),
      recordType: type,
      urlRecordType: type.toLowerCase() === 'funding opportunity' ? 'OP' : '',
      domain: '',
      title: String(x?.title ?? '').trim(),
      url: String(x?.url ?? '').trim(),
      image: this.imageUrl(x?.image),
    };
  }

  // "2026|abc.jpg" -> IMAGE_BASE + "2026/abc.jpg". Poora link ho to wahi. Base na ho to ''.
  private imageUrl(v: unknown): string {
    const s = String(v ?? '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (!IMAGE_BASE) return '';
    return IMAGE_BASE + s.replace(/\|/g, '/');
  }

  /* ---------- Stats ---------- */
  get totalCount(): number {
    return this.items.length;
  }

  // Funding opportunities (urlRecordType = "OP")
  get grantCount(): number {
    return this.items.filter((x) => x.urlRecordType === 'OP').length;
  }

  // Alag-alag recordType ke naam (filter buttons ke liye)
  get typeNames(): string[] {
    return [...new Set(this.items.map((x) => x.recordType).filter(Boolean))];
  }

  countOf(type: string): number {
    return this.items.filter((x) => x.recordType === type).length;
  }

  /* ---------- List ---------- */
  get filtered(): FavoriteItem[] {
    const kw = this.keyword.trim().toLowerCase();

    const list = this.items.filter((x) => {
      if (this.filter !== 'all' && x.recordType !== this.filter) return false;
      if (kw && !`${x.title} ${x.recordType}`.toLowerCase().includes(kw)) return false;
      return true;
    });

    if (this.sortKey === 'az') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (this.sortKey === 'za') return [...list].sort((a, b) => b.title.localeCompare(a.title));
    return list; // API ka order
  }

  /* ---------- Images ---------- */
  isBroken(g: FavoriteItem): boolean {
    return this.brokenImages.has(g.id);
  }

  markBroken(g: FavoriteItem): void {
    this.brokenImages.add(g.id);
  }

  /* ---------- Actions ---------- */
  setFilter(f: string): void {
    this.filter = f;
  }

  showAll(): void {
    this.filter = 'all';
    this.keyword = '';
  }

  viewGrant(g: FavoriteItem): void {
    // API ka url pehle se slug hai (koi "/" nahi), phir bhi last part le lete hain
    const slug = g.url.split('/').filter(Boolean).pop() ?? '';

    if (g.urlRecordType === 'OP' && slug) {
      this.router.navigate(['/grant', slug]);
      return;
    }
    this.noti.show('info', 'Not available', `${g.recordType} cannot be opened from here yet.`);
  }

  /* ---------- Remove (bookmark se hatana) ---------- */
  isBusy(g: FavoriteItem): boolean {
    return this.busyIds.has(g.id);
  }

  remove(g: FavoriteItem): void {
    if (this.isBusy(g)) return;
    this.busyIds.add(g.id);

    // removeBookmark API: bookmarkId = list wali recordId, baaki 0 / khali
    const payload = {
      bookmarkId: Number(g.id),
      referenceId: 0,
      memberId: 0,
      recordType: '',
    };

    // Remove API ka response kuch bhi ho, GetBookmarks dobara chalta hai.
    // Phir list me dekhte hain ki item sach me hata ya nahi.
    const afterRemove = (serverMessage: string) => {
      this.busyIds.delete(g.id);

      this.load(true, () => {
        const stillThere = this.items.some((x) => x.id === g.id);

        if (!stillThere) {
          this.archivedIds.delete(g.id);
          this.noti.show('success', 'Removed', 'Grant removed from your saved list.');
        } else {
          this.noti.show('error', 'Remove failed', serverMessage);
        }
        this.cdr.detectChanges();
      });
    };

    this.api.removeBookmark(payload as any).subscribe({
      next: (res: any) => afterRemove(res?.message || 'The grant is still in your list.'),
      error: (err: any) =>
        afterRemove(`Could not remove the grant${err?.status ? ` (error ${err.status})` : ''}.`),
    });
  }

  /* ---------- Archive / Unarchive ---------- */
  isArchived(g: FavoriteItem): boolean {
    return this.archivedIds.has(g.id);
  }

  toggleArchive(g: FavoriteItem): void {
    if (this.isBusy(g)) return;

    const memberIndex = this.auth.getMemberKey(); // cookie wala encrypted member key
    // refIndex = grant ki id, encrypted (jaise "S6tyO4CjFgi/kyA8YhBomg||")
    const refIndex = this.common.encryptData1(String(g.grantId));

    if (!memberIndex || !refIndex) {
      this.noti.show('error', 'Archive failed', 'Could not prepare the request. Please log in again.');
      return;
    }

    const wasArchived = this.isArchived(g);
    const refType = g.urlRecordType || 'OP'; // "OP"

    const request$ = wasArchived
      ? this.api.deleteArchive({ memberIndex, refIndex, refType })
      : this.api.addOrUpdateArchive({ memberIndex, recordIndex: '', refIndex, refType, recIPAddress: '' });

    this.busyIds.add(g.id);

    request$.subscribe({
      next: (res: any) => {
        this.busyIds.delete(g.id);

        if (res?.status === 1) {
          if (wasArchived) this.archivedIds.delete(g.id);
          else this.archivedIds.add(g.id);

          this.noti.show(
            'success',
            wasArchived ? 'Removed from archive' : 'Archived',
            res?.message || (wasArchived ? 'Grant removed from archive.' : 'Grant added to archive.'),
          );
        } else {
          this.noti.show('error', 'Archive failed', res?.message || 'Please try again.');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.busyIds.delete(g.id);
        this.noti.show('error', 'Archive failed', 'Something went wrong. Please try again.');
        this.cdr.detectChanges();
      },
    });
  }

  browse(): void {
    this.router.navigateByUrl('/latest');
  }
}