import { Component, Input, booleanAttribute, inject } from '@angular/core';
import { Router } from '@angular/router';
import { COMPARE_MAX, CompareService } from '../../core/compare';
import { friendlyUrl } from '../../core/grant-utils';
import { NotiPopupService } from '../../core/notipopup';
import { Buttons } from '../buttons/buttons';

// "Add to Compare" button. Kisi bhi grant list / detail panel me:
// <app-compare-button [url]="g.url" [title]="g.title" />
// compact = sirf icon (cards ke liye)
@Component({
  selector: 'app-compare-button',
  imports: [Buttons],
  template: `
    @if (compact) {
      <button
        type="button"
        class="icon"
        [class.wide]="text"
        [class.on]="added"
        [attr.aria-pressed]="added"
        [attr.aria-label]="label"
        [title]="label"
        (click)="toggle($event)"
        (keydown.enter)="$event.stopPropagation()"
      >
        <i class="bi" [class]="text ? 'bi-grid' : 'bi-columns-gap'"></i> {{ text }}
      </button>
    } @else {
      <app-buttons variant="outline" icon="bi-columns-gap" (click)="toggle($event)">
        {{ label }}
      </app-buttons>
      @if (compare.items().length >= 2) {
        <app-buttons (click)="open()">Compare ({{ compare.items().length }})</app-buttons>
      }
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .icon {
      flex: 0 0 36px;
      width: 36px;
      height: 36px;
      border: var(--border);
      border-radius: var(--radiusSm);
      background: var(--cardBgClr);
      color: var(--textClr);
      cursor: pointer;
    }
    /* text wala: bina border, "Archive" / "Remove" jaise link */
    .icon.wide {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex: 0 0 auto;
      width: auto;
      height: 32px;
      padding: 0 8px;
      border-color: transparent;
      background: transparent;
      font: 600 13px var(--fontFamily);
    }
    .icon:hover,
    .icon.on {
      border-color: var(--primaryClr);
      background: var(--primaryLightClr);
      color: var(--primaryClr);
    }
    .icon.wide:hover,
    .icon.wide.on {
      border-color: transparent;
    }
  `,
})
export class CompareButton {
  @Input() url?: string;
  @Input() title = '';
  @Input({ transform: booleanAttribute }) compact = false;
  @Input() text = ''; // compact button me icon ke saath chhota text

  compare = inject(CompareService);
  private router = inject(Router);
  private noti = inject(NotiPopupService);

  get added(): boolean {
    return this.compare.has(friendlyUrl(this.url));
  }

  get label(): string {
    return this.added ? 'Remove from Compare' : 'Add to Compare';
  }

  toggle(ev: Event): void {
    ev.stopPropagation(); // card click se details page na khule
    const result = this.compare.toggle({ slug: friendlyUrl(this.url), title: this.title });
    if (result === 'full') this.noti.info(`You can compare up to ${COMPARE_MAX} grants.`);
    if (result === 'invalid') this.noti.error('This grant cannot be compared.');
    if (result === 'added' && this.compact) {
      this.noti.success(`Added to compare (${this.compare.items().length} of ${COMPARE_MAX}).`);
    }
  }

  open(): void {
    this.router.navigate(['/compare']);
  }
}
