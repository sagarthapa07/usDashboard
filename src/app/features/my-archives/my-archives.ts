import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ArchiveApiItem, ArchiveSortKey, ArchiveSortOption } from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { NotiPopupService, NotiType } from '../../core/notipopup';

@Component({
  selector: 'app-my-archives',
  imports: [FormsModule],
  templateUrl: './my-archives.html',
  styleUrl: './my-archives.scss',
})
export class MyArchives implements OnInit {
  private router = inject(Router);
  private api = inject(Api);
  private auth = inject(Auth);
  private noti = inject(NotiPopupService);

  sortOptions: ArchiveSortOption[] = [
    { key: 'recent', label: 'Default order' },
    { key: 'az', label: 'Title: A to Z' },
    { key: 'za', label: 'Title: Z to A' },
  ];

  items = signal<ArchiveApiItem[]>([]);
  keyword = signal('');
  sortKey = signal<ArchiveSortKey>('recent');

  loading = signal(true);
  errorMsg = signal('');

  confirmId = signal<string | null>(null); // Delete ke liye 2-step confirm
  busyId = signal<string | null>(null); // jis item par API chal rahi hai

  /* ---------- list ---------- */
  filtered = computed(() => {
    const kw = this.keyword().trim().toLowerCase();
    const all = this.items();
    const list = kw ? all.filter((x) => x.title.toLowerCase().includes(kw)) : [...all];

    const key = this.sortKey();
    if (key === 'az') return list.sort((a, b) => a.title.localeCompare(b.title));
    if (key === 'za') return list.sort((a, b) => b.title.localeCompare(a.title));
    return list; // API ka order
  });

  ngOnInit(): void {
    this.load();
  }

  /* ---------- notification ---------- */
  // NOTE: NotiPopupService ka method naam / arguments alag ho to sirf yahi badalna
  private toast(type: NotiType, title: string, message: string): void {
    this.noti.show(type, title, message);
  }

  /* ---------- API ---------- */
  // silent = true: delete ke baad list chupchap refresh (loading screen nahi dikhegi)
  load(silent = false): void {
    const memberKey = this.auth.getMemberKey();

    if (!memberKey) {
      this.loading.set(false);
      this.errorMsg.set('Please log in again to see your archive.');
      return;
    }

    if (!silent) this.loading.set(true);
    this.errorMsg.set('');

    this.api.getArchives(memberKey).subscribe({
      next: (res) => {
        if (res?.status === 1) {
          this.items.set(res.archives ?? []);
        } else {
          this.items.set([]);
          this.errorMsg.set(res?.message || 'Could not load archived grants.');
        }
        this.loading.set(false);
      },
      error: () => {
        this.errorMsg.set('Could not load archived grants. Please try again.');
        this.loading.set(false);
      },
    });
  }

  /* ---------- helpers ---------- */
  // "opportunity/op/<slug>" -> "<slug>"
  slugOf(g: ArchiveApiItem): string {
    return g.url.split('/').filter(Boolean).pop() ?? '';
  }

  /* ---------- actions ---------- */
  // Archive se hatao (grant My Grants me wapas dikhega)
  restore(g: ArchiveApiItem): void {
    this.removeFromArchive(g, 'restore');
  }

  // Pehle click par "Confirm?", dusre click par delete
  askDelete(g: ArchiveApiItem): void {
    if (this.confirmId() === g.recordIndex) {
      this.confirmId.set(null);
      this.removeFromArchive(g, 'delete');
    } else {
      this.confirmId.set(g.recordIndex);
    }
  }

  private removeFromArchive(g: ArchiveApiItem, mode: 'restore' | 'delete'): void {
    if (this.busyId()) return;

    const memberKey = this.auth.getMemberKey();
    if (!memberKey) {
      this.toast('error', 'Session expired', 'Please log in again.');
      return;
    }

    this.busyId.set(g.recordIndex);

    this.api
      .deleteArchive({
        memberIndex: memberKey,
        refIndex: g.refIndex,
        refType: g.refType,
      })
      .subscribe({
        next: (res) => {
          this.busyId.set(null);

          if (res?.status === 1) {
            if (mode === 'restore') {
              this.toast('success', 'Grant restored', 'The grant is back in My Grants.');
            } else {
              this.toast('success', 'Grant deleted', 'The grant was removed from your archive.');
            }
            // Delete ke baad list API dobara chalegi
            this.load(true);
          } else {
            this.toast('error', 'Something went wrong', res?.message || 'Please try again.');
          }
        },
        error: () => {
          this.busyId.set(null);
          this.toast('error', 'Something went wrong', 'Please try again.');
        },
      });
  }

  resetSearch(): void {
    this.keyword.set('');
  }

  viewGrant(g: ArchiveApiItem): void {
    const slug = this.slugOf(g);
    if (slug) this.router.navigate(['/grant', slug]);
  }

  goToMyGrants(): void {
    this.router.navigateByUrl('/my-grants');
  }
}