import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { COMPARE_MAX, CompareService } from './compare';

describe('CompareService', () => {
  let service: CompareService;
  const item = (n: number) => ({ slug: `g${n}`, title: `Grant ${n}` });

  beforeEach(() => {
    sessionStorage.removeItem('gfu_compare');
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    service = TestBed.inject(CompareService);
  });
  afterEach(() => sessionStorage.removeItem('gfu_compare'));

  it('adds and removes a grant', () => {
    expect(service.toggle(item(1))).toBe('added');
    expect(service.has('g1')).toBe(true);
    expect(service.toggle(item(1))).toBe('removed');
    expect(service.has('g1')).toBe(false);
  });

  it('stops at the limit', () => {
    for (let i = 0; i < COMPARE_MAX; i++) service.toggle(item(i));
    expect(service.toggle(item(99))).toBe('full');
    expect(service.items().length).toBe(COMPARE_MAX);
  });

  it('rejects an empty slug', () => {
    expect(service.toggle({ slug: '', title: 'x' })).toBe('invalid');
  });
});
