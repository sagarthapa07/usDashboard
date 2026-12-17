import { Component, effect, inject } from '@angular/core';
import { ActivityService } from '../../core/activity.service';

const SHOW_MS = 8000;

// "Removed from history  [Undo]" - app.html me ek hi baar lagta hai
@Component({
  selector: 'app-undo-toast',
  template: `
    <div role="status">
      @if (undo(); as u) {
        <div class="toast-box">
          <span>{{ u.text }}</span>
          <button type="button" (click)="undo.set(null); u.run()">Undo</button>
        </div>
      }
    </div>
  `,
  styleUrl: './undo-toast.scss',
})
export class UndoToast {
  readonly undo = inject(ActivityService).undo;

  constructor() {
    // Naya toast aate hi timer dobara shuru
    effect((onCleanup) => {
      if (!this.undo()) return;
      const t = setTimeout(() => this.undo.set(null), SHOW_MS);
      onCleanup(() => clearTimeout(t));
    });
  }
}
