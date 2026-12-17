import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { RecentItem, RecentType } from '../../../datatype';
import { ActivityService, timeAgo } from '../../core/activity.service';
import { MENU_ROUTES, RECENT_TYPES } from '../../core/mock-data';
import { ContinueActivity } from '../continue-activity/continue-activity';

const FIRST_ROWS = 5; // "View all activity" se pehle itne record

const TABS: { label: string; types: RecentType[] }[] = [
  { label: 'All activity', types: [] },
  { label: 'Grants', types: ['grant'] },
  { label: 'Donors', types: ['donor'] },
  { label: 'Resources', types: ['article', 'ebook', 'proposal', 'webinar'] },
];

/* Do jagah chalta hai:
   - Dashboard : <app-recently-viewed [limit]="5" />  (chhota card + View All)
   - /recently-viewed : "My Activity" page (limit nahi)                          */
@Component({
  selector: 'app-recently-viewed',
  imports: [ContinueActivity, DatePipe, RouterLink],
  templateUrl: './recently-viewed.html',
  styleUrl: './recently-viewed.scss',
})
export class RecentlyViewed {
  private activity = inject(ActivityService);
  private router = inject(Router);
  private clearBox = viewChild<ElementRef<HTMLDialogElement>>('clearBox');

  limit = input(0); // 0 = poora page

  readonly tabs = TABS;
  readonly types = RECENT_TYPES;
  readonly pageRoute = MENU_ROUTES['rv'];
  readonly timeAgo = timeAgo;

  readonly total = computed(() => this.activity.recent().length);
  readonly latest = computed(() => this.activity.recent().slice(0, this.limit()));

  /* ---------- Tabs, search, sort ---------- */
  tab = signal(TABS[0]);
  query = signal('');
  oldestFirst = signal(false);
  expanded = signal(false);

  readonly found = computed(() => {
    const { types } = this.tab();
    const q = this.query().trim().toLowerCase();
    const list = this.activity
      .recent()
      .filter(
        (r) =>
          (!types.length || types.includes(r.type)) &&
          `${r.title} ${RECENT_TYPES[r.type].label}`.toLowerCase().includes(q),
      );
    return this.oldestFirst() ? list.reverse() : list;
  });

  readonly canExpand = computed(() => this.found().length > FIRST_ROWS);
  readonly shown = computed(() =>
    this.expanded() ? this.found() : this.found().slice(0, FIRST_ROWS),
  );

  // Today / Yesterday / December 12, 2026
  readonly groups = computed(() => {
    const out: { label: string; items: RecentItem[] }[] = [];
    for (const r of this.shown()) {
      const label = dayLabel(r.viewedAt);
      const last = out.at(-1);
      if (last?.label === label) last.items.push(r);
      else out.push({ label, items: [r] });
    }
    return out;
  });

  pickTab(t: (typeof TABS)[number]): void {
    this.tab.set(t);
    this.expanded.set(false);
  }

  search(value: string): void {
    this.query.set(value);
    this.expanded.set(false);
  }

  /* ---------- Records ---------- */
  // Icon aur type ka rang
  tone(r: RecentItem): Record<string, string> {
    const c = RECENT_TYPES[r.type].color;
    return { '--acc': `var(--acc-${c})`, '--tint': `var(--tint-${c})` };
  }

  // Detail page khud API se fresh data lata hai
  open(item: RecentItem): void {
    this.router.navigateByUrl(item.url);
  }

  remove(item: RecentItem): void {
    this.activity.removeRecent(item);
  }

  askClear(): void {
    this.clearBox()?.nativeElement.showModal();
  }

  clearAll(): void {
    this.clearBox()?.nativeElement.close();
    this.activity.clearRecent();
  }
}

function dayLabel(time: number): string {
  const day = new Date(time);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day.toDateString() === new Date().toDateString()) return 'Today';
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
