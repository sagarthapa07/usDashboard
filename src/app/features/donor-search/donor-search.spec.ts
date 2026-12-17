import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DonorQuery } from '../../../datatype';
import { ActivityService } from '../../core/activity.service';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { DonorSearch } from './donor-search';

const donor = (n: number) => ({
  id: `ein-${n}`, kind: 'Private Foundation', name: `Fund ${n}`, ein: '123456789', city: 'Boston', state: 'MA', website: n === 1 ? 'https://fund.org/' : null,
  mission: null, assets: 5, assetsYear: 2024, areas: ['Education'], latestDate: '2025-11-01', amountType: 'paid', awards: 3, total: 9, firstYear: 2022,
  lastYear: 2024, acceptsApplications: false, hasOpportunities: false, similar: [], types: [], filings: [],
});

describe('DonorSearch', () => {
  let fixture: ComponentFixture<DonorSearch>;
  let api: jasmine.SpyObj<Api>;
  const el = () => fixture.nativeElement as HTMLElement;
  const query = () => api.getDonors.calls.mostRecent().args[0] as DonorQuery;
  const settle = async () => {
    await new Promise((ok) => setTimeout(ok, 350));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    api = jasmine.createSpyObj<Api>('Api', ['getDonors', 'getDonorFacets', 'getDonor', 'getDonorOpportunities']);
    api.getDonors.and.returnValue(of({ total: 42, items: [donor(1), donor(2)] as any }));
    api.getDonorFacets.and.returnValue(of({ states: ['Massachusetts'], focus: ['Texas'], areas: ['Education'], updated: null }));
    api.getDonor.and.callFake((id) => of({ ...donor(Number(id.slice(4))) } as any));
    await TestBed.configureTestingModule({
      imports: [DonorSearch],
      providers: [
        provideZonelessChangeDetection(), provideRouter([]),
        { provide: Api, useValue: api },
        { provide: Auth, useValue: { getMemberId: () => 7, getMemberKey: () => 'k' } },
        { provide: ActivityService, useValue: { resume: () => null, remember: () => {}, forget: () => {}, viewed: () => {} } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DonorSearch);
    await settle();
  });
  afterEach(() => localStorage.clear());

  it('shows real donors with a Previous Awards link', () => {
    const cards = el().querySelectorAll('.dn-c');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('EIN 12-3456789');
    expect(cards[0].querySelector('.dn-pa')!.getAttribute('href')).toBe('/donor-awards/ein-1');
    expect(cards[1].querySelector('.dn-u')!.textContent).toContain('Information Not Available');
  });

  it('sends search, filter, sort and page to the API; reset clears them', async () => {
    const c = fixture.componentInstance;
    c.setKeyword('art');
    c.applyFilter({ countries: ['Massachusetts'], focuses: ['Texas'], areas: ['Education'] });
    c.setSort('az');
    c.goTo(3);
    await settle();
    expect(query()).toEqual({ q: 'art', states: ['Massachusetts'], focus: ['Texas'], areas: ['Education'], ids: null, sort: 'az', page: 3, pageSize: 12 });
    c.resetAll();
    await settle();
    expect(query()).toEqual(jasmine.objectContaining({ q: '', states: [], focus: [], areas: [], page: 1 }));
  });

  it('remembers saved donors for this member', async () => {
    el().querySelector<HTMLElement>('.dn-h')!.click();
    fixture.componentInstance.toggleSavedOnly();
    await settle();
    expect(query().ids).toEqual(['ein-1']);
    expect(localStorage.getItem('gfu_activity_donors_7')).toBe('["ein-1"]');
  });

  it('shows Retry after an error', async () => {
    api.getDonors.and.returnValue(throwError(() => new Error('down')));
    fixture.componentInstance.setKeyword('x');
    await settle();
    expect(el().querySelector('[role=alert]')!.textContent).toContain('could not be loaded');
    api.getDonors.and.returnValue(of({ total: 1, items: [donor(1)] as any }));
    el().querySelector<HTMLElement>('[role=alert] button')!.click();
    await settle();
    expect(el().querySelectorAll('.dn-c').length).toBe(1);
  });
});
