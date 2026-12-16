import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { FundingInsights } from './funding-insights';
import { addMonths, arcPath, change, isoDay, niceStep } from './insight-utils';
import { rangeAmount } from '../../core/grant-utils';

describe('FundingInsights', () => {
  let fixture: ComponentFixture<FundingInsights>;
  let component: FundingInsights;
  let api: jasmine.SpyObj<Api>;

  const answer = (p: any): number => {
    if (p.issues.length > 1) return 1400;
    if (p.issues.length) return p.issues[0] === 'Health' ? 900 : 300;
    return 2000;
  };

  // Is mahine ki 2 grants + pichhle mahine ki 1
  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1).toDateString();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toDateString();
  const grants = [
    { postDate: thisMonth, grantSize: '$1000 to $10,000' },
    { postDate: thisMonth, grantSize: 'Not Available' },
    { postDate: lastMonth, grantSize: '$1 Million to $50 Million' },
  ];
  const reply = (p: any): any =>
    of(
      p.pageSize > 100
        ? { successCode: 1, item1: grants, item2: 3 }
        : { successCode: 1, item1: [], item2: answer(p) },
    );

  beforeEach(async () => {
    sessionStorage.clear();
    api = jasmine.createSpyObj<Api>('Api', [
      'advanceGrantsSearch',
      'getGrantsByStateCounty',
      'decryptData',
    ]);
    api.advanceGrantsSearch.and.callFake(reply);
    // States page wali API: Texas 766, baaki 100
    api.getGrantsByStateCounty.and.callFake(
      (p: any) =>
        of({ successCode: 1, result: { item1: [], item2: p.states[0] === 'Texas' ? 766 : 100 } }) as any,
    );

    await TestBed.configureTestingModule({
      imports: [FundingInsights],
      providers: [
        provideZonelessChangeDetection(),
        { provide: Api, useValue: api },
        { provide: Auth, useValue: { getMemberId: () => 1, getMemberKey: () => '1' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FundingInsights);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  it('shows every tab without errors', () => {
    for (const t of component.tabs) {
      component.tab.set(t.key);
      fixture.detectChanges();
    }
    expect(component.loading()).toBeFalse();
    expect(component.failed()).toBeFalse();
  });

  it('adds funding month by month from each grant', () => {
    expect(component.trend().slice(-2).map((m) => m.funding)).toEqual([25_500_000, 5500]);
    expect(component.funding()).toBe(25_505_500);
    component.trendMode.set('funding');
    expect(component.line().points.at(-1)!.label).toBe('$5.5K');
  });

  it('shows no funding when the list is incomplete', () => {
    api.advanceGrantsSearch.and.callFake(
      (p: any) => (p.pageSize > 100 ? of({ successCode: 1, item1: grants, item2: 9 }) : reply(p)) as any,
    );
    component.setMonths('3');
    component.trendMode.set('funding');
    expect(component.funding()).toBeNull();
    expect(component.trendFailed()).toBeTrue();
  });

  it('counts Others as grants outside all sectors', () => {
    const s = component.sectors();
    expect(s[0].label).toBe('Healthcare');
    expect(s.at(-1)!.count).toBe(600);
    expect(s.reduce((a, x) => a + x.percent, 0)).toBeCloseTo(100);
  });

  it('takes state counts from the States page API', () => {
    expect(component.topStates()[0]).toEqual({ code: 'TX', name: 'Texas', count: 766 });
    expect(component.statesReady()).toBeTrue();
    expect(component.reportReady('state')).toBeTrue();
  });

  it('never sends includeExpired with deadline dates', () => {
    const all = api.advanceGrantsSearch.calls.allArgs().map(([p]) => p);
    expect(all.filter((p) => p.filterBy === 'DD').length).toBe(2);
    expect(all.every((p) => p.includeExpired === (p.filterBy === 'PD'))).toBeTrue();
  });

  it('retry asks only for missing numbers', () => {
    api.advanceGrantsSearch.and.returnValue(throwError(() => new Error('down')));
    component.setMonths('6');
    expect(component.failed()).toBeTrue();
    expect(component.reportReady('sector')).toBeFalse();

    api.advanceGrantsSearch.calls.reset();
    component.setMonths('12'); // pehle se cache me
    expect(component.failed()).toBeFalse();
    expect(api.advanceGrantsSearch).toHaveBeenCalledTimes(1); // sirf sample list
  });
});

describe('insight-utils', () => {
  it('handles dates, change and steps', () => {
    expect(isoDay(addMonths(new Date(2026, 2, 31), -1))).toBe('2026-02-28');
    expect(change(110, 100)).toBeCloseTo(10);
    expect(change(5, 0)).toBeNull();
    expect([0, 2.3, 130, 290].map(niceStep)).toEqual([1, 5, 200, 500]);
    expect(arcPath(0, 1)).not.toContain('NaN');
    expect(
      [
        'Less than $1000',
        '$10,000 to $100,000',
        '$500,000 to $1 Million',
        'More than $1 million',
        'More than $100 Million',
        'Not Mentioned',
      ].map(rangeAmount),
    ).toEqual([500, 55_000, 750_000, 1_000_000, 100_000_000, 0]);
  });
});
