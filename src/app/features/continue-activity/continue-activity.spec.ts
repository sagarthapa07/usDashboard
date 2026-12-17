import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { WorkCard, WorkPage } from '../../../datatype';
import { ActivityService } from '../../core/activity.service';
import { ContinueActivity } from './continue-activity';

const card = (page: WorkPage, url: string, age: number): WorkCard => ({
  page, url, detail: page, note: '', savedAt: Date.now() - age, state: {},
});

describe('ContinueActivity', () => {
  let fixture: ComponentFixture<ContinueActivity>;
  const work = signal<WorkCard[]>([]);
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    work.set([]);
    await TestBed.configureTestingModule({
      imports: [ContinueActivity],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ActivityService, useValue: { work, forget: jasmine.createSpy() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ContinueActivity);
    await fixture.whenStable();
  });

  it('shows the empty state', () => {
    expect(el().querySelector('.ca-empty')).toBeTruthy();
  });

  it('shows one card for each action first, the rest behind Show all', async () => {
    work.set([
      card('map', '/grants/map', 1),
      card('latest', '/latest', 2),
      card('search', '/advanced-search', 3),
      card('article', '/article/a', 4),
    ]);
    await fixture.whenStable();
    const labels = () => [...el().querySelectorAll('.ca-btn')].map((b) => b.textContent!.trim());
    expect(labels()).toEqual(['Continue Browsing', 'Resume Search', 'Continue Reading']);

    el().querySelector<HTMLElement>('.ca-link')!.click();
    await fixture.whenStable();
    expect(labels().length).toBe(4);
  });

  it('opens the page with resume=1', async () => {
    const go = spyOn(TestBed.inject(Router), 'navigateByUrl');
    work.set([card('map', '/grants/map', 1)]);
    await fixture.whenStable();
    el().querySelector<HTMLElement>('.ca-btn')!.click();
    expect(go).toHaveBeenCalledWith('/grants/map?resume=1');
  });
});
