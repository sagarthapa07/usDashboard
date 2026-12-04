import { Component, HostListener } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PUBLIC_FOOTER } from '../../core/mock-data';

@Component({
  selector: 'app-public-footer',
  imports: [RouterLink],
  templateUrl: './public-footer.html',
  styleUrl: './public-footer.scss',
})
export class PublicFooter {
  info = PUBLIC_FOOTER;
  supportOpen = false;

  openSupport(): void {
    this.supportOpen = true;
  }

  @HostListener('document:keydown.escape')
  closeSupport(): void {
    this.supportOpen = false;
  }
}