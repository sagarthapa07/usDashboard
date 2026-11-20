import { ChangeDetectorRef, Component, HostListener, PLATFORM_ID, inject } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { GrantDetail, RelatedGrant } from '../../../datatype';
import { Api } from '../../core/api';

type RailKey = 'state' | 'thematic';

// Page ka data: GrantDetail + API ka original HTML content
interface GrantDetailVM extends GrantDetail {
  contentHtml: string;
}

@Component({
  selector: 'app-grant-details',
  imports: [DatePipe],
  templateUrl: './grant-details.html',
  styleUrl: './grant-details.scss',
})
export class GrantDetails {
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // TODO: logged-in user se lena
  private readonly memberId = 139118;

  /* =====================================================
     DATA
     ===================================================== */
  detail: GrantDetailVM | null = null;
  loading = true;
  errorMsg = '';
  private slug = '';

  // Hero ke andar rang-birangi bars (image na ho tab)
  bars = [
    { h: 105, c: '#ef4a5a' },
    { h: 150, c: '#f0872e' },
    { h: 175, c: '#f2c94c' },
    { h: 135, c: '#22a99a' },
    { h: 100, c: '#5b5bd6' },
  ];

  /* =====================================================
     CAROUSEL STATE
     ===================================================== */
  perPage = 4; // ek baar me kitne cards (screen ke hisaab se)
  page: Record<RailKey, number> = { state: 0, thematic: 0 };

  /* =====================================================
     ACTIONS STATE
     ===================================================== */
  copied = false;
  saved = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: Api,
    private cdr: ChangeDetectorRef,
  ) {
    this.updatePerPage();

    // URL ka slug badalte hi data dobara load karo
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((p) => {
      this.slug = p.get('id') ?? '';
      this.page = { state: 0, thematic: 0 };
      this.copied = false;
      this.saved = false;

      if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
      this.load();
    });
  }

  /* =====================================================
     DETAIL API
     ===================================================== */
  load(): void {
    if (!this.isBrowser) return;

    const slug = this.slug;
    this.detail = null;
    this.errorMsg = '';

    if (!slug) {
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    // Latest / Upcoming / Deadline-free page se detail pehle aa chuki ho to
    // API mat chalao, seedha dikha do (loading nahi dikhegi)
    const cached = this.api.peekGrantDetail(slug);
    if (cached) {
      try {
        this.detail = this.mapDetail(cached, slug);
      } catch (e) {
        console.error('Grant detail map error:', e, cached);
        this.detail = null;
      }
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .subscribe({
        next: (res: any) => {
          if (slug !== this.slug) return; // beech me dusri grant khul gayi

          try {
            this.detail = this.mapDetail(res, slug);
          } catch (e) {
            console.error('Grant detail map error:', e, res);
            this.detail = null;
          }
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Grant detail API error:', err);
          if (slug !== this.slug) return;
          this.detail = null;
          this.errorMsg = `HTTP ${err?.status ?? ''} ${err?.message ?? ''}`;
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  private mapDetail(res: any, slug: string): GrantDetailVM | null {
    const r = res?.result ?? (res?.grantTitle ? res : null);
    if (!r) return null;

    const contentHtml: string = r.grantContent ?? '';
    const intro = (r.shortIntro ?? '').trim() || this.stripHtml(contentHtml).slice(0, 300);

    // Focus areas (duplicate hata ke)
    const focusAreas = [
      ...new Set(
        (r.grantFocusAreas ?? [])
          .map((f: any) => (f.subIssueName || f.issueName || '').trim())
          .filter(Boolean) as string[],
      ),
    ];

    // Counties
    const counties = [
      ...new Set(
        (r.grantCounties ?? [])
          .map((c: any) => (c.countyName || c.name || '').trim())
          .filter(Boolean) as string[],
      ),
    ];

    // States: pehle grantStates array, nahi to statestring
    let states: string[] = (r.grantStates ?? []).map((s: any) => s.stateName).filter(Boolean);
    if (!states.length) {
      states = (r.statestring ?? '')
        .split(']-[')
        .map((s: string) => s.replace(/[\[\]]/g, '').trim())
        .filter(Boolean);
    }
    if ((r.stcttype ?? '').toUpperCase().includes('ALL STATES') || states.length >= 50) {
      states = ['All States'];
    }

    const duration = /not mentioned/i.test(r.grantDuration ?? '')
      ? 'Not mentioned'
      : r.grantDuration || 'Not mentioned';

    return {
      id: String(r.grantIndex ?? slug),
      title: (r.grantTitle ?? '').trim(),
      shortTitle: (r.grantTitle ?? '').trim(),
      intro,
      image: r.grantLogoImage ?? '',
      posted: this.toIso(r.postDate ?? ''),
      deadline: r.onGoingGrants === 1 ? '' : this.toIso(r.deadLineDate ?? ''),
      grantSize: r.grantSize || 'Not Available',
      duration,
      donor: (r.donorAgency ?? '').trim(),
      category: r.grantType || 'Grant',
      overview: [],
      focusAreas,
      counties,
      states,
      websiteUrl: r.linkUrl ?? '',
      relatedState: [], // TODO: related API aane par
      relatedThematic: [], // TODO: related API aane par
      contentHtml,
    };
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // "November 13, 2026" -> "2026-11-13"
  private toIso(text: string): string {
    const d = new Date(`${text} 12:00:00`);
    if (isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  /* =====================================================
     CAROUSEL helpers
     ===================================================== */
  @HostListener('window:resize')
  updatePerPage(): void {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1400;
    this.perPage = w > 1280 ? 4 : w > 900 ? 3 : w > 600 ? 2 : 1;

    // Screen chhoti/badi hone par page out-of-range na ho
    (['state', 'thematic'] as RailKey[]).forEach((k) => {
      this.page[k] = Math.min(this.page[k], this.pageCount(k) - 1);
    });
  }

  private items(key: RailKey): RelatedGrant[] {
    if (!this.detail) return [];
    return key === 'state' ? this.detail.relatedState : this.detail.relatedThematic;
  }

  visible(key: RailKey): RelatedGrant[] {
    const start = this.page[key] * this.perPage;
    return this.items(key).slice(start, start + this.perPage);
  }

  pageCount(key: RailKey): number {
    return Math.max(1, Math.ceil(this.items(key).length / this.perPage));
  }

  dots(key: RailKey): number[] {
    return Array.from({ length: this.pageCount(key) }, (_, i) => i);
  }

  prev(key: RailKey): void {
    const n = this.pageCount(key);
    this.page[key] = (this.page[key] - 1 + n) % n;
  }

  next(key: RailKey): void {
    const n = this.pageCount(key);
    this.page[key] = (this.page[key] + 1) % n;
  }

  goTo(key: RailKey, i: number): void {
    this.page[key] = i;
  }

  // Related card par click (abhi related list khali hai, API aane par kaam karega)
  openRelated(r: RelatedGrant): void {
    this.router.navigate(['/grant', String(r.id)]);
  }

  /* =====================================================
     ACTIONS
     ===================================================== */
  visitWebsite(): void {
    const url = this.detail?.websiteUrl;
    if (!url) {
      console.log('Official website link nahi hai');
      return;
    }
    window.open(url, '_blank', 'noopener');
  }

  copyUrl(): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;

    navigator.clipboard.writeText(window.location.href).then(() => {
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    });
  }

  setAlert(): void {
    console.log('Set grant alert:', this.detail?.id); // TODO: alert API
  }

  toggleSave(): void {
    this.saved = !this.saved; // TODO: save API
  }

  goBack(): void {
    this.router.navigateByUrl('/latest');
  }
}
