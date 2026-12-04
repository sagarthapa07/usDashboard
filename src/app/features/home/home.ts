import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthTopbar } from '../../shared/auth-topbar/auth-topbar';
import { PublicFooter } from '../../shared/public-footer/public-footer';
import { FeatureCard } from '../../shared/feature-card/feature-card';

import {
  HOME_AUDIENCE,
  HOME_AUDIENCE_HEAD,
  HOME_CTA,
  HOME_FAQ,
  HOME_FAQ_TITLE,
  HOME_FEATURES,
  HOME_FEATURES_BTN,
  HOME_FEATURES_HEAD,
  HOME_HERO,
  HOME_HERO_PANEL,
  HOME_JOURNEY,
  HOME_MEMBERSHIP,
  HOME_STEPS,
  HOME_STEPS_HEAD,
  HOME_WHY,
} from '../../core/mock-data';

@Component({
  selector: 'app-home',
  imports: [RouterLink, AuthTopbar, PublicFooter,FeatureCard],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  // Real app me ye sab CMS / API se aa sakta hai
  hero = HOME_HERO;
  panel = HOME_HERO_PANEL;
  journey = HOME_JOURNEY;
  featuresHead = HOME_FEATURES_HEAD;
  featuresBtn = HOME_FEATURES_BTN;
  features = HOME_FEATURES;
  why = HOME_WHY;
  audienceHead = HOME_AUDIENCE_HEAD;
  audience = HOME_AUDIENCE;
  stepsHead = HOME_STEPS_HEAD;
  steps = HOME_STEPS;
  membership = HOME_MEMBERSHIP;
  faqTitle = HOME_FAQ_TITLE;
  faq = HOME_FAQ;
  cta = HOME_CTA;

  // Card ke mini UI me har line ke aage ka icon
  miniIcons = ['bi-check2', 'bi-plus-lg', 'bi-arrow-up-right'];
}