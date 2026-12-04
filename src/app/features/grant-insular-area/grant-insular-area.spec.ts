import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GrantInsularArea } from './grant-insular-area';

describe('GrantInsularArea', () => {
  let component: GrantInsularArea;
  let fixture: ComponentFixture<GrantInsularArea>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GrantInsularArea]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GrantInsularArea);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
