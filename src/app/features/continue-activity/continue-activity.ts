import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { WorkCard, WorkPageInfo } from '../../../datatype';
import { ActivityService, timeAgo } from '../../core/activity.service';
import { WORK_PAGES } from '../../core/mock-data';

// Card par dikhane layak data
interface CardView {
  work: WorkCard;
  info: WorkPageInfo;
  line: string;
  chips: string[];
}

@Component({
  selector: 'app-continue-activity',
  templateUrl: './continue-activity.html',
  styleUrl: './continue-activity.scss',
})
export class ContinueActivity {
  private activity = inject(ActivityService);
  private router = inject(Router);

  limit = input(3); // itne card dikhte hain, baaki "Show all" par

  readonly timeAgo = timeAgo;
  showAll = signal(false);

  // Pehle har button (Resume Search / Continue Browsing / Continue Reading) ka sabse naya kaam,
  // phir baaki, taaki teeno buttons ek nazar me dikhe
  private sorted = computed<CardView[]>(() => {
    const all = this.activity.work().map(toCard);
    const top = all.filter((w, i) => all.findIndex((x) => x.info.action === w.info.action) === i);
    return [...top, ...all.filter((w) => !top.includes(w))];
  });

  readonly total = computed(() => this.sorted().length);
  readonly cards = computed(() =>
    this.showAll() ? this.sorted() : this.sorted().slice(0, this.limit()),
  );

  // ?resume=1 dekh kar page apni purani state lagata hai aur apni API chalata hai
  resume(w: WorkCard): void {
    this.router.navigateByUrl(`${w.url}?resume=1`);
  }

  remove(w: WorkCard): void {
    this.activity.dismiss(w);
  }
}

// Search wale page: line fixed hai, filters chips me. Grant / article / ebook: line = record ka naam.
function toCard(work: WorkCard): CardView {
  const info = WORK_PAGES[work.page];
  const parts = info.desc ? `${work.detail} · ${work.note}`.split(' · ') : [work.note];
  return { work, info, line: info.desc ?? work.detail, chips: parts.filter(Boolean) };
}
