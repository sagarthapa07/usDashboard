import { NgClass } from '@angular/common';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { FavApiItem, FavCollection, FavItem, FavKind } from '../../../datatype';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { FAV_COLLECTIONS } from '../../core/mock-data';
import { NotiPopupService, NotiType } from '../../core/notipopup';

type DrawerKind = FavKind | 'all';
type DrawerSort = 'recent' | 'title';

// API ke recordType -> collection kind
const KIND_BY_TYPE: Record<string, FavKind> = {
  'funding opportunity': 'funding',
  'sample proposal': 'proposal',
  ebook: 'ebook',
  article: 'article',
  'training video': 'video',
  course: 'course',
};

// Image na ho to thumbnail ka colour
const TONE_BY_KIND: Record<FavKind, string> = {
  funding: 'blue',
  proposal: 'green',
  ebook: 'purple',
  article: 'orange',
  video: 'red',
  course: 'teal',
  donor: 'navy',
};

@Component({
  selector: 'app-my-favorites',
  imports: [FormsModule, NgClass],
  templateUrl: './my-favorites.html',
  styleUrl: './my-favorites.scss',
})
export class MyFavorites implements OnInit {
  private router = inject(Router);
  private api = inject(Api);
  private auth = inject(Auth);
  private noti = inject(NotiPopupService);

  collections = FAV_COLLECTIONS;

  items = signal<FavItem[]>([]);
  loading = signal(true);
  errorMsg = signal('');
  busyId = signal<string | number | null>(null); // jis item par API chal rahi hai

  sortOptions: { key: DrawerSort; label: string }[] = [
    { key: 'recent', label: 'Default order' },
    { key: 'title', label: 'Title: A to Z' },
  ];

  keyword = signal(''); // upar ka "Search all your favorites"
  openKind = signal<DrawerKind | null>(null); // drawer band hai to null
  drawerKeyword = signal('');
  drawerSort = signal<DrawerSort>('recent');

  ngOnInit(): void {
    this.load();
  }

  /* ---------- notification ---------- */
  // NOTE: NotiPopupService ka method naam alag ho to sirf yahi badalna
  private toast(type: NotiType, title: string, message: string): void {
    try {
      this.noti.show(type, title, message);
    } catch (e) {
      console.error('Notification method galat hai, notipopup service check karo', e);
    }
  }

  /* ---------- API ---------- */
  // silent = true: action ke baad list chupchap refresh (loading screen nahi dikhegi)
  load(silent = false): void {
    const memberKey = this.auth.getMemberKey();

    if (!memberKey) {
      this.loading.set(false);
      this.errorMsg.set('Please log in again to see your favorites.');
      return;
    }

    if (!silent) this.loading.set(true);
    this.errorMsg.set('');

    this.api.getFavorites(memberKey).subscribe({
      next: (res) => {
        if (res?.status === 1) {
          const list = (res.favorites ?? [])
            .map((f) => this.toItem(f))
            .filter((x): x is FavItem => x !== null);
          this.items.set(list);
        } else {
          this.items.set([]);
          this.errorMsg.set(res?.message || 'Could not load your favorites.');
        }
        this.loading.set(false);
      },
      error: () => {
        this.errorMsg.set('Could not load your favorites. Please try again.');
        this.loading.set(false);
      },
    });
  }

  private toItem(f: FavApiItem): FavItem | null {
    const kind = KIND_BY_TYPE[(f.recordType || '').trim().toLowerCase()];
    if (!kind) return null;

    return {
      id: f.id,
      kind,
      title: (f.title || '').trim(),
      meta: '',
      tone: TONE_BY_KIND[kind],
      icon: this.collections.find((c) => c.kind === kind)?.icon ?? 'bi-heart',
      addedOn: '',
      image: f.image,
      url: f.url,
      recordId: f.recordId,
      refType: f.urlRecordType,
    };
  }

  /* ---------- helpers ---------- */
  count(kind: FavKind): number {
    return this.items().filter((x) => x.kind === kind).length;
  }

  // Card ke andar ke bullet titles
  preview(c: FavCollection): FavItem[] {
    return this.items()
      .filter((x) => x.kind === c.kind)
      .slice(0, c.preview);
  }

  singleLabel(it: FavItem): string {
    return this.collections.find((c) => c.kind === it.kind)?.single ?? '';
  }

  // "opportunity/op/<slug>" -> "<slug>"
  private slugOf(it: FavItem): string {
    return (it.url ?? '').split('/').filter(Boolean).pop() ?? '';
  }

  /* ---------- Recently saved card ---------- */
  recent = computed(() => this.items().filter((x) => x.kind === 'funding').slice(0, 4));

  /* ---------- drawer ---------- */
  drawerTitle = computed(() => {
    const k = this.openKind();
    if (k === 'all') return 'Search results';
    return this.collections.find((c) => c.kind === k)?.label ?? '';
  });

  drawerIcon = computed(() => {
    const k = this.openKind();
    if (k === 'all') return 'bi-search';
    return this.collections.find((c) => c.kind === k)?.icon ?? 'bi-heart';
  });

  drawerTotal = computed(() => {
    const k = this.openKind();
    return k === 'all' ? this.items().length : this.count(k as FavKind);
  });

  drawerItems = computed(() => {
    const kw = this.drawerKeyword().trim().toLowerCase();
    const kind = this.openKind();

    const list = this.items().filter((x) => {
      if (kind !== 'all' && x.kind !== kind) return false;
      if (kw && !x.title.toLowerCase().includes(kw)) return false;
      return true;
    });

    if (this.drawerSort() === 'title') return list.sort((a, b) => a.title.localeCompare(b.title));
    return list; // API ka order
  });

  open(kind: FavKind): void {
    this.openKind.set(kind);
    this.drawerKeyword.set('');
    this.drawerSort.set('recent');
  }

  // Upar ke search me Enter dabane par saare favorites me dhundhta hai
  openSearch(): void {
    const kw = this.keyword().trim();
    if (!kw) return;
    this.openKind.set('all');
    this.drawerKeyword.set(kw);
    this.drawerSort.set('recent');
  }

  close(): void {
    this.openKind.set(null);
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    this.close();
  }

  /* ---------- actions ---------- */
  // Favorite hatao: bookmark/Remove (id = bookmark id)
  unfavorite(it: FavItem): void {
    if (this.busyId()) return;
    this.busyId.set(it.id);

    this.api.removeResourceBookmark({ id: String(it.id) }).subscribe({
      next: (res) => {
        this.busyId.set(null);
        if (res?.status === 1) {
          this.items.update((list) => list.filter((x) => x.id !== it.id));
          this.toast('success', 'Removed', 'Removed from your favorites.');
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

  // Archive me daalo: Member/AddOrUpdateArchive
  archive(it: FavItem): void {
    if (this.busyId()) return;

    const memberKey = this.auth.getMemberKey();
    if (!memberKey || !it.recordId) {
      this.toast('error', 'Session expired', 'Please log in again.');
      return;
    }

    this.busyId.set(it.id);

    this.api
      .addOrUpdateArchive({
        memberIndex: memberKey,
        recordIndex: '', // naya archive, isliye khaali
        refIndex: it.recordId,
        refType: it.refType || 'OP',
        recIPAddress: '',
      })
      .subscribe({
        next: (res) => {
          this.busyId.set(null);
          if (res?.status === 1) {
            this.load(true); // list dobara lao
            this.toast('success', 'Archived', 'The grant was moved to My Archives.');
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

  openItem(it: FavItem): void {
    // Abhi sirf grants ka details page hai
    if (it.kind !== 'funding') return;
    const slug = this.slugOf(it);
    if (slug) this.router.navigate(['/grant', slug]);
  }

  browse(): void {
    this.router.navigateByUrl('/latest');
  }
}