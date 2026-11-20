import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotiPopupService, NotiType } from '../../core/notipopup';

@Component({
  selector: 'app-noti-popup',
  templateUrl: './noti-popup.html',
  styleUrl: './noti-popup.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotiPopup {
  readonly noti = inject(NotiPopupService);

  // Har type ka bootstrap icon
  readonly icons: Record<NotiType, string> = {
    success: 'bi-check-lg',
    error: 'bi-x-lg',
    warning: 'bi-exclamation-lg',
    info: 'bi-info-lg',
  };
}