import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotiPopup } from './shared/noti-popup/noti-popup';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NotiPopup],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('dashboard');
}
