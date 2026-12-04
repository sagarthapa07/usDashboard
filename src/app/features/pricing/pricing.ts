import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthTopbar } from '../../shared/auth-topbar/auth-topbar';
import { PublicFooter } from '../../shared/public-footer/public-footer';
import {
  PRICING_COMPARE,
  PRICING_HEAD,
  PRICING_NOTE,
  PRICING_PLANS,
  PRICING_ROWS,
} from '../../core/mock-data';

@Component({
  selector: 'app-pricing',
  imports: [RouterLink, AuthTopbar, PublicFooter],
  templateUrl: './pricing.html',
  styleUrl: './pricing.scss',
})
export class Pricing {
  head = PRICING_HEAD;
  plans = PRICING_PLANS;
  compare = PRICING_COMPARE;
  rows = PRICING_ROWS;
  note = PRICING_NOTE;
}