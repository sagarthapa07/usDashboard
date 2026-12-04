import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthTopbar } from '../../shared/auth-topbar/auth-topbar';
import { PublicFooter } from '../../shared/public-footer/public-footer';
import { FeatureCard } from '../../shared/feature-card/feature-card';
import { PremiumTabKey } from '../../../datatype';
import {
  PREMIUM_FEATURES,
  PREMIUM_HERO,
  PREMIUM_PAGE_TEXT,
  PREMIUM_TABS,
} from '../../core/mock-data';

@Component({
  selector: 'app-premium-features',
  imports: [RouterLink, AuthTopbar, PublicFooter, FeatureCard],
  templateUrl: './premium-features.html',
  styleUrl: './premium-features.scss',
})
export class PremiumFeatures {
  hero = PREMIUM_HERO;
  text = PREMIUM_PAGE_TEXT;
  tabs = PREMIUM_TABS;
  features = PREMIUM_FEATURES;

  active: PremiumTabKey = 'All';

  get visible() {
    return this.active === 'All'
      ? this.features
      : this.features.filter((f) => f.category === this.active);
  }

  get countText(): string {
    return this.text.countText.replace('{count}', String(this.visible.length));
  }

  select(key: PremiumTabKey): void {
    this.active = key;
  }
}