import { Component, Input } from '@angular/core';
import { HomeFeature } from '../../../datatype'; // path apne datatype.ts ke hisaab se

@Component({
  selector: 'app-feature-card',
  templateUrl: './feature-card.html',
  styleUrl: './feature-card.scss',
})
export class FeatureCard {
  @Input({ required: true }) feature!: HomeFeature;

  // Card ke mini UI me har line ke aage ka icon
  miniIcons = ['bi-check2', 'bi-plus-lg', 'bi-arrow-up-right'];
}