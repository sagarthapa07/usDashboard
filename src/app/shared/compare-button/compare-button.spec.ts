import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CompareService } from '../../core/compare';
import { CompareButton } from './compare-button';

describe('CompareButton', () => {
  beforeEach(() => {
    sessionStorage.removeItem('gfu_compare');
    TestBed.configureTestingModule({
      imports: [CompareButton],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
  });
  afterEach(() => sessionStorage.removeItem('gfu_compare'));

  it('toggles the grant by its slug', async () => {
    const f = TestBed.createComponent(CompareButton);
    f.componentRef.setInput('url', '/opportunity/us-op/Some-Grant');
    f.componentRef.setInput('title', 'Some Grant');
    await f.whenStable();
    const btn = f.nativeElement.querySelector('button');
    btn.click();
    await f.whenStable();
    expect(TestBed.inject(CompareService).has('Some-Grant')).toBe(true);
    expect(f.nativeElement.textContent).toContain('Remove from Compare');
  });
});
