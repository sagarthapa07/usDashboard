import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotiPopup } from './noti-popup';

describe('NotiPopup', () => {
  let component: NotiPopup;
  let fixture: ComponentFixture<NotiPopup>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotiPopup]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotiPopup);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
