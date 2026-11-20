import { TestBed } from '@angular/core/testing';

import { Notipopup } from './notipopup';

describe('Notipopup', () => {
  let service: Notipopup;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Notipopup);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
