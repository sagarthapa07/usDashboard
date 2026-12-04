import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FullSiteSearch } from './full-site-search';

describe('FullSiteSearch', () => {
  let component: FullSiteSearch;
  let fixture: ComponentFixture<FullSiteSearch>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FullSiteSearch]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FullSiteSearch);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
