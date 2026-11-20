import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { NotiPopup } from './shared/noti-popup/noti-popup';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, NotiPopup],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('dashboard');
}
