import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { GrantCardData } from '../../../datatype';

// Image na aaye ya toot jaye to ye dikhegi
const FALLBACK_IMG = '/png/grant-default.png';

@Component({
  selector: 'app-card',
  imports: [DatePipe],
  templateUrl: './card.html',
  styleUrl: './card.scss',
})
export class Card {
  @Input({ required: true }) grant!: GrantCardData;
  @Input() variant: 'tile' | 'detailed' | 'row' = 'tile';
  @Input() selected = false; // row design: selected row highlight

  @Output() favToggle = new EventEmitter<GrantCardData>();
  @Output() view = new EventEmitter<GrantCardData>();

  // Deadline me kitne din bache
  get daysLeft(): number {
    const diff = new Date(this.grant.deadline).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400000));
  }

  get amountAvailable(): boolean {
    return !/not available/i.test(this.grant.amount);
  }

  // Image khali / "null" / "undefined" ho to default image
  get imageSrc(): string {
    const raw = String(this.grant?.image ?? '').trim();
    const bad = !raw || ['null', 'undefined'].includes(raw.toLowerCase());
    return bad ? FALLBACK_IMG : raw;
  }

  // Image load na ho (403 / 404) to default lagao. Default bhi fail ho to loop nahi banta.
  onImgError(ev: Event): void {
    const el = ev.target as HTMLImageElement;
    if (el.dataset['fallback'] === '1') return;
    el.dataset['fallback'] = '1';
    el.src = FALLBACK_IMG;
  }

  onFav(): void {
    this.grant.isFav = !this.grant.isFav;
    this.favToggle.emit(this.grant);
  }

  onView(): void {
    this.view.emit(this.grant);
  }
}