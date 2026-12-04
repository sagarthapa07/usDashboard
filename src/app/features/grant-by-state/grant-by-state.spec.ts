import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GrantByState } from './grant-by-state';

describe('GrantByState', () => {
  let component: GrantByState;
  let fixture: ComponentFixture<GrantByState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GrantByState]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GrantByState);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
