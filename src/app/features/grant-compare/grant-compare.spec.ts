import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';

import { Api } from '../../core/api';
import { GrantCompare } from './grant-compare';

describe('GrantCompare', () => {
  let api: any;
  let component: any;

  beforeEach(() => {
    sessionStorage.removeItem('gfu_compare');
    api = jasmine.createSpyObj('Api', [
      'addBookmark',
      'removeBookmark',
      'getUsGrantDetail',
      'clearCache',
    ]);
    TestBed.configureTestingModule({
      imports: [GrantCompare],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: Api, useValue: api },
      ],
    });
    const fixture = TestBed.createComponent(GrantCompare);
    fixture.detectChanges();
    component = fixture.componentInstance;
    component.memberId = 1;
    component.columns.set([{ slug: 'a', grantId: 9, saved: false, bookmarkId: 0 }]);
  });

  it('sends one request on double click', () => {
    const res$ = new Subject<any>();
    api.addBookmark.and.returnValue(res$);
    component.toggleSave(component.columns()[0]);
    component.toggleSave(component.columns()[0]);
    expect(api.addBookmark).toHaveBeenCalledTimes(1);

    res$.next({ successCode: 1, result: { favoriteId: 5 } });
    res$.complete();
    expect(component.columns()[0]).toEqual(
      jasmine.objectContaining({ saved: true, bookmarkId: 5 }),
    );
    expect(component.busy.size).toBe(0);
  });

  it('reads the id from the detail API when the save response has none', () => {
    api.addBookmark.and.returnValue(of({ successCode: 1, result: null }));
    api.getUsGrantDetail.and.returnValue(of({ result: { favoriteId: 77 } }));
    component.toggleSave(component.columns()[0]);
    expect(component.columns()[0].bookmarkId).toBe(77);
  });

  it('exports every row to a valid zip with text-only cells', async () => {
    const cells = {
      areas: ['Housing', 'Equity'],
      match: ['26%'],
      amount: ['$1 to $2'],
      deadline: ['Ongoing'],
      type: ['Grant'],
      eligible: ['First point', '=1+1'],
      states: ['Missouri'],
      counties: [],
    };
    component.columns.set([{ slug: 'a', title: 'A & B <x>', donor: 'City', website: '', cells }]);
    let blob!: Blob;
    spyOn(URL, 'createObjectURL').and.callFake((b: any) => ((blob = b), 'blob:x'));
    spyOn(HTMLAnchorElement.prototype, 'click');
    component.exportExcel();

    const text = await blob.text();
    expect(text.startsWith('PK')).toBe(true);
    expect(text).toContain('A &amp; B &lt;x&gt;');
    expect(text).toContain('• First point\n• =1+1');
    expect(text).toContain('Housing, Equity');
    expect(text).toContain('Focus Counties');
    expect(text).not.toContain('<f>');
  });

  it('shows ten chips until expanded', () => {
    const c: any = { cells: { counties: Array.from({ length: 14 }, (_, i) => 'C' + i) } };
    expect(component.chips(c, 'counties').length).toBe(10);
    expect(component.hiddenChips(c, 'counties')).toBe(4);
    component.toggleChips('counties');
    expect(component.chips(c, 'counties').length).toBe(14);
  });
});
