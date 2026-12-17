import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { AwardQuery, DonorAward } from '../../../datatype';
import { ActivityService } from '../../core/activity.service';
import { Api } from '../../core/api';
import { DonorAwards } from './donor-awards';
import { areaChart, shortMoney, ticks } from './donor-awards.util';

const award = (id: number, over: Partial<DonorAward> = {}): DonorAward => ({
  id, recipientId: id * 10, name: `Org ${id}`, kind: 'org', city: 'Boston', state: 'MA', country: 'US', ein: null, uei: null,
  type: 'paid', amount: 1000 * id, outlays: null, year: 2024, awardDate: null, startDate: null, endDate: null, title: null,
  purpose: 'GENERAL SUPPORT', category: 'Education', categorySource: 'NTEE', officialId: '1', source: 'IRS Form 990-PF',
  sourceUrl: '/filings/1.xml', ...over,
});
const donor = (id: string) => ({
  id, kind: 'Private Foundation', name: `Foundation ${id}`, ein: '123456789', agencyCode: null, abbreviation: null, parent: null,
  city: 'Boston', state: 'MA', website: null, mission: null, assets: null, assetsYear: null, areas: ['Education'], latestDate: null,
  amountType: 'paid', awards: 2, total: 3000, firstYear: 2022, lastYear: 2024, hasOpportunities: false, similar: [],
  types: [{ type: 'paid', firstYear: 2022, lastYear: 2024, awards: 2 }, { type: 'approved_future', firstYear: 2023, lastYear: 2023, awards: 1 }],
  filings: [{ objectId: 'a', year: 2024, submitted: '2025-05-01', reported: 3000, itemized: 2000, unitemized: 1000 }],
});
const stats = {
  type: 'paid', from: 2022, to: 2024, awards: 2, total: 12_400_000, outlays: null, average: 1500, median: 1500, recipients: 5, individuals: 0,
  largest: { amount: 2000, year: 2024, name: 'Org 2', recipientId: 20, kind: 'org' }, smallest: null, firstTime: 3, repeat: 2,
  years: [{ year: 2022, awards: 1, total: 1000 }, { year: 2024, awards: 1, total: 2000 }],
  states: [{ state: 'MA', awards: 2, total: 3000 }], categories: [{ category: 'NONE', awards: 2, total: 3000 }], unitemized: 1000,
};

describe('DonorAwards', () => {
  let fixture: ComponentFixture<DonorAwards>;
  let api: jasmine.SpyObj<Api>;
  const params = new BehaviorSubject(convertToParamMap({ donorId: 'ein-1' }));
  const el = () => fixture.nativeElement as HTMLElement;
  const text = (q: string) => el().querySelector(q)?.textContent?.replace(/\s+/g, ' ').trim();
  const lastQuery = () => api.getDonorAwards.calls.mostRecent().args[1] as AwardQuery;
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await new Promise((ok) => setTimeout(ok, 150));
      await fixture.whenStable();
    }
  };

  beforeEach(async () => {
    params.next(convertToParamMap({ donorId: 'ein-1' }));
    api = jasmine.createSpyObj<Api>('Api', ['getDonor', 'getDonorAnalytics', 'getDonorAwards', 'getDonorRecipient', 'getDonorAward', 'donorCsvUrl', 'donorSourceUrl']);
    api.getDonor.and.callFake((id) => of(donor(id) as any));
    api.getDonorAnalytics.and.returnValue(of(stats as any));
    api.getDonorAwards.and.returnValue(of({ total: 25, amount: 3000, items: [award(1), award(2, { title: 'Bridge', state: null, country: 'Canada' })] }));
    api.getDonorRecipient.and.callFake((_, id) =>
      of({ id, name: 'Org 2', kind: 'org', city: 'Boston', state: 'MA', country: 'US', ein: '987654321', uei: null,
        totals: [{ type: 'paid', awards: 1, total: 2000, firstYear: 2024, lastYear: 2024 }], awards: [award(2)],
        others: [{ id: 'ein-2', name: 'Other Fund', kind: '', type: 'paid', awards: 1, total: 500, firstYear: 2023, lastYear: 2023, exact: false }] } as any));
    api.getDonorAward.and.returnValue(of({ ...award(2), official: { text: null, facts: [['Award type', 'Grant']] }, filing: null } as any));
    api.donorCsvUrl.and.callFake((id, q) => `csv/${id}?state=${q.state}`);
    api.donorSourceUrl.and.callFake((u) => `api${u}`);

    await TestBed.configureTestingModule({
      imports: [DonorAwards],
      providers: [
        provideZonelessChangeDetection(), provideRouter([]),
        { provide: Api, useValue: api },
        { provide: ActivityService, useValue: { viewed: () => {} } },
        { provide: ActivatedRoute, useValue: { paramMap: params } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DonorAwards);
    await settle();
  });

  it('shows the donor, the numbers and the table from the API', () => {
    expect(text('.who h2')).toBe('Foundation ein-1');
    expect([...el().querySelectorAll('.kpi strong')].map((x) => x.textContent!.trim())).toEqual(['2', '$12.4M', '5', '$1,500']);
    expect(el().querySelectorAll('tbody tr').length).toBeGreaterThan(1);
    expect(text('.table-box tbody tr td.text')).toBe('Information Not Available');
    expect(text('.bars.teal .name')).toBe('Not classified');
    expect(text('.origin .ok')).toBe('Matches');
    expect(el().querySelectorAll('.chart .year').length).toBe(3); // khali 2023 bhi dikhta hai
  });

  it('sends filters, sorting and paging to the API, and the same filters to the CSV', async () => {
    const c = fixture.componentInstance;
    c.pageNo.set(3);
    el().querySelector<HTMLElement>('.bars button')!.click(); // state = MA
    c.setFilter({ range: 3, q: 'org' });
    c.sortBy('amount');
    await settle();
    expect(lastQuery()).toEqual(jasmine.objectContaining({ state: 'MA', min: '50000', max: '250000', q: 'org', sort: 'amount', dir: 'desc', page: 1, from: 2022, to: 2024 }));
    expect(el().querySelector('.band-tools a')!.getAttribute('href')).toBe('csv/ein-1?state=MA');
    c.resetFilters();
    c.setPeriod('2024');
    await settle();
    expect(lastQuery()).toEqual(jasmine.objectContaining({ state: '', from: 2024, to: 2024 }));
  });

  it('keeps paid and approved money apart', async () => {
    fixture.componentInstance.setType('approved_future');
    await settle();
    expect(api.getDonorAnalytics.calls.mostRecent().args[1]).toEqual({ type: 'approved_future', from: 2023, to: 2023 });
    expect(text('.kpi:nth-child(2) small')).toBe('Approved for Future Payment');
  });

  it('opens the recipient drawer and closes it with Escape', async () => {
    el().querySelectorAll<HTMLElement>('.table-box tbody tr')[1].click();
    await settle();
    expect(text('.drawer h2')).toBe('Org 2');
    expect(text('.drawer .ids')).toContain('98-7654321');
    expect(text('.drawer .list:last-of-type')).toContain('matched by name and state');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await settle();
    expect(el().querySelector('.drawer.on')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('starts again for another donor, and can retry after an error', async () => {
    fixture.componentInstance.setFilter({ q: 'abc' });
    api.getDonor.and.returnValue(throwError(() => ({ status: 0 })));
    params.next(convertToParamMap({ donorId: 'ein-2' }));
    await settle();
    expect(text('.state b')).toBe('Award history could not be loaded');
    expect(el().querySelector('.kpi')).toBeNull();

    api.getDonor.and.callFake((id) => of(donor(id) as any));
    el().querySelector<HTMLElement>('.state button')!.click();
    await settle();
    expect(text('.who h2')).toBe('Foundation ein-2');
    expect(lastQuery().q).toBe('');
    expect(api.getDonorAwards.calls.mostRecent().args[0]).toBe('ein-2');
  });
});

describe('donor awards helpers', () => {
  it('formats money', () => {
    expect([0, 950, 1500, 35_000, 999_999, 12_400_000, 3_700_000_000].map(shortMoney)).toEqual(['$0', '$950', '$1.5K', '$35K', '$1M', '$12.4M', '$3.7B']);
    expect(shortMoney(null)).toBe('Information Not Available');
  });

  it('picks round axis numbers that cover the highest value', () => {
    expect(ticks(3_700_000)).toEqual([0, 1e6, 2e6, 3e6, 4e6]);
    for (const n of [1, 7, 99, 12_345, 8.1e9]) expect(ticks(n).at(-1)!).toBeGreaterThanOrEqual(n);
  });

  it('draws one year as a point and keeps points inside the chart', () => {
    expect(areaChart([{ year: 2024, total: 5, awards: 1 }], 600).area).toBe('');
    const c = areaChart([{ year: 2021, total: 5, awards: 1 }, { year: 2024, total: 9, awards: 1 }], 600);
    expect(c.points.length).toBe(4);
    expect(c.points.every((p) => p.x >= c.left && p.x <= c.right && p.y >= 0 && p.y <= c.floor)).toBeTrue();
  });
});
