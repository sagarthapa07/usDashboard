import { TestBed } from '@angular/core/testing';

import { GrantUtils } from './grant-utils';

describe('GrantUtils', () => {
  let service: GrantUtils;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GrantUtils);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
