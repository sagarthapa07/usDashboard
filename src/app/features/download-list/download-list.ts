import { Component, Inject, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Buttons } from '../../shared/buttons/buttons'; // apne buttons component ka path
import { DownloadItem } from '../../../datatype';
import {
  DOWNLOAD_COVER_PALETTE,
  DOWNLOAD_LIMIT,
  DOWNLOAD_MONTHLY_LIMIT,
  DOWNLOAD_PAGE_TEXT,
  MENU_ROUTES,
} from '../../core/mock-data';
import { DOCUMENT } from '@angular/common';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';

// GetMemberDownloads ko ek valid (encrypted) proposalId chahiye, khali par server error deta hai
const DOWNLOADS_PROPOSAL_ID = 'HUpCQNVKrkAmZOJpTlIVuw||';

// PDF ka base url. documentFile "2024|abc.pdf" aata hai. Purani site me PDF kis poore URL se
// khulti hai wo yahan daalo. Khali hai to Download dabane par "File link not available" dikhega.
const DOWNLOAD_FILE_BASE = '';

@Component({
  selector: 'app-download-list',
  imports: [Buttons],
  templateUrl: './download-list.html',
  styleUrl: './download-list.scss',
})
export class DownloadList implements OnInit, OnDestroy {
  private api = inject(Api);
  private auth = inject(Auth);

  text = DOWNLOAD_PAGE_TEXT;
  limit = DOWNLOAD_LIMIT;
  monthlyLimit = DOWNLOAD_MONTHLY_LIMIT;

  items = signal<DownloadItem[]>([]);
  used = signal(0);
  toast = signal('');

  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  // Kitne download bache / progress bar / buttons ka state
  left = computed(() => Math.max(0, this.limit - this.used()));
  usedShown = computed(() => Math.min(this.used(), this.limit));
  percent = computed(() => (this.usedShown() / this.limit) * 100);
  isFull = computed(() => this.left() < 1);
  canDownloadAll = computed(() => this.items().some((i) => !i.done) && !this.isFull());
  message = computed(() =>
    this.isFull()
      ? 'Download limit reached. New downloads open in your next plan period.'
      : `${this.left()} downloads left`,
  );

  constructor(
    private router: Router,
    @Inject(DOCUMENT) private doc: Document,
  ) {}

  ngOnInit(): void {
    // Hamesha fresh list (force = true)
    this.api
      .getMemberDownloadsCached(
        {
          memberId: this.auth.getMemberKey(),
          platform: this.auth.getPlatform(),
          planId: this.auth.getPlanKey(),
          proposalId: DOWNLOADS_PROPOSAL_ID,
        },
        true,
      )
      .subscribe({
        next: (res) => {
          if (res?.status !== 1) console.error('GetMemberDownloads:', res?.message);

          const list = (res?.memberDownloads ?? []).map(
            (d) =>
              ({
                id: d.id,
                title: (d.title ?? '').replace(/\s+/g, ' ').trim(),
                done: d.isDownloaded === 1,
                url: this.fileUrl(d.documentFile),
              }) as unknown as DownloadItem,
          );
          this.items.set(list);
          this.used.set(list.filter((i) => i.done).length);
        },
        error: (err) => {
          console.error('GetMemberDownloads failed:', err);
          this.items.set([]);
          this.used.set(0);
        },
      });
  }

  ngOnDestroy(): void {
    clearTimeout(this.toastTimer);
  }

  // "2024|abc.pdf" -> BASE + "2024/abc.pdf"
  private fileUrl(documentFile?: string): string {
    if (!DOWNLOAD_FILE_BASE || !documentFile) return '';
    return DOWNLOAD_FILE_BASE + documentFile.replace('|', '/');
  }

  /* ---------- Cover ka colour (title se fixed colour milta hai) ---------- */
  coverStyle(title: string): string {
    const hash = [...title].reduce((a, c) => a + c.charCodeAt(0), 0);
    const [c, c2] = DOWNLOAD_COVER_PALETTE[hash % DOWNLOAD_COVER_PALETTE.length];
    return `--c:${c};--c2:${c2}`;
  }

  /* ---------- Actions ---------- */
  addMore(): void {
    this.router.navigate([MENU_ROUTES['lib']]);
  }

  download(item: DownloadItem): void {
    // Pehle se downloaded hai to dobara file do, limit count mat badhao
    if (item.done) {
      this.triggerFile(item);
      return;
    }
    this.startDownload(item);
  }

  downloadAll(): void {
    if (!this.canDownloadAll()) return;
    let count = 0;
    for (const item of this.items()) {
      if (item.done) continue;
      if (!this.startDownload(item)) break;
      count++;
    }
    if (count) this.showToast(`${count} proposal(s) downloaded`);
  }

  remove(item: DownloadItem): void {
    // TODO: remove ki API ban jaye to yahan call karna
    this.items.update((list) => list.filter((i) => i.id !== item.id));
    this.showToast('Removed from your list');
  }

  /* ---------- Private helpers ---------- */
  private startDownload(item: DownloadItem): boolean {
    if (this.isFull()) {
      this.showToast(`Download limit (${this.limit}) reached.`);
      return false;
    }
    if (!this.triggerFile(item)) return false;

    this.used.update((u) => u + 1);
    this.items.update((list) => list.map((i) => (i.id === item.id ? { ...i, done: true } : i)));
    this.api.clearDownloadsCache();
    return true;
  }

  // File download. Link na ho to false (aur used count nahi badhega)
  private triggerFile(item: DownloadItem): boolean {
    const url = (item as any).url as string;
    if (!url) {
      this.showToast('File link not available yet.');
      return false;
    }

    const a = this.doc.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.download = `sample-proposal-${item.id}.pdf`;
    this.doc.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }

  private showToast(message: string): void {
    this.toast.set(message);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 2200);
  }
}