import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PremiumFeatures } from './premium-features';

describe('PremiumFeatures', () => {
  let component: PremiumFeatures;
  let fixture: ComponentFixture<PremiumFeatures>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PremiumFeatures]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PremiumFeatures);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
