import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { RecentItem } from '../../../datatype';
import { ActivityService } from '../../core/activity.service';
import { RecentlyViewed } from './recently-viewed';

describe('RecentlyViewed', () => {
  let fixture: ComponentFixture<RecentlyViewed>;
  const recent = signal<RecentItem[]>([]);
  const service = {
    recent,
    work: signal([]),
    removeRecent: jasmine.createSpy('removeRecent'),
    clearRecent: jasmine.createSpy('clearRecent'),
  };
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    recent.set(
      Array.from({ length: 7 }, (_, i) => ({
        id: String(i), title: 'Grant ' + i, type: 'grant' as const, url: '/grant/g' + i, viewedAt: Date.now() - i,
      })),
    );
    await TestBed.configureTestingModule({
      imports: [RecentlyViewed],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ActivityService, useValue: service },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RecentlyViewed);
    await fixture.whenStable();
  });

  it('limits the dashboard card and shows View All', async () => {
    expect(el().querySelectorAll('.rec').length).toBe(5);
    expect(el().querySelector('.foot')!.textContent).toContain('Showing 5 of 7 records');
    el().querySelector<HTMLElement>('.foot .link')!.click();
    await fixture.whenStable();
    expect(el().querySelectorAll('.rec').length).toBe(7);
    fixture.componentRef.setInput('limit', 5);
    await fixture.whenStable();
    expect(el().querySelectorAll('.mini-row').length).toBe(5);
    expect(el().querySelector('.mini .link')?.getAttribute('href')).toBe('/recently-viewed');
  });

  it('opens, removes, and clears only after confirming', async () => {
    const go = spyOn(TestBed.inject(Router), 'navigateByUrl');
    el().querySelector<HTMLElement>('.record-name button')!.click();
    expect(go).toHaveBeenCalledWith('/grant/g0');

    el().querySelector<HTMLElement>('.rec .icon-btn')!.click();
    expect(service.removeRecent).toHaveBeenCalledWith(recent()[0]);

    el().querySelector<HTMLElement>('.section-head .link')!.click();
    await fixture.whenStable();
    expect(el().querySelector('dialog')!.offsetHeight).toBeGreaterThan(0);
    expect(service.clearRecent).not.toHaveBeenCalled();
    el().querySelector<HTMLElement>('.dlg-btn.danger')!.click();
    expect(service.clearRecent).toHaveBeenCalled();
  });

  it('filters by tab and search, and groups by day', async () => {
    recent.set([
      { ...recent()[0], title: 'Trails Grant' },
      { id: 'd', title: 'Ford Foundation', type: 'donor', url: '/donor-search?donor=1', viewedAt: Date.now() - 86_400_000 },
    ]);
    await fixture.whenStable();
    const texts = (q: string) => [...el().querySelectorAll(q)].map((x) => x.textContent!.trim());
    expect(texts('.date-group')).toEqual(['Today', 'Yesterday']);

    el().querySelectorAll<HTMLElement>('.tab')[2].click();
    await fixture.whenStable();
    expect(texts('.record-name button')).toEqual(['Ford Foundation']);

    const input = el().querySelector('input')!;
    input.value = 'trails';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(texts('.empty b')).toEqual(['No matching activity']);
  });

  it('shows the empty state', async () => {
    recent.set([]);
    await fixture.whenStable();
    expect(el().querySelector('.empty')).toBeTruthy();
  });
});
