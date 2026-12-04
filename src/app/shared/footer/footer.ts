import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandInfo, FooterInfo } from '../../../datatype';
import { MOCK_BRAND, MOCK_FOOTER } from '../../core/mock-data';

interface ExternalLink {
  label: string;
  url: string;
}

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  /* DATA: mock-data.ts se (baad me API se aayega) */
  brand: BrandInfo = MOCK_BRAND;
  info: FooterInfo = MOCK_FOOTER;

  year = new Date().getFullYear();

  readonly helpUrl = 'https://support.grantsforus.app/hc/en-us/requests/new';

  readonly legalLinks: ExternalLink[] = [
    { label: 'Terms', url: 'https://fundsforngospremium.com/terms' },
    { label: 'Privacy Policy', url: 'https://fundsforngospremium.com/privacy-policy' },
    { label: 'Cookie Policy', url: 'https://fundsforngospremium.com/cookie-policy' },
    { label: 'Disclaimer', url: 'https://fundsforngospremium.com/disclaimer' },
    { label: 'Acceptable Use Policy', url: 'https://fundsforngospremium.com/acceptable-use-policy' },
  ];

  scrollTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}