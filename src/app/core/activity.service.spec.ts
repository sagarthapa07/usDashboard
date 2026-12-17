import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ActivityService } from './activity.service';
import { ACTIVITY_PREFIX, Auth } from './auth';

const DAY = 86_400_000;
const login = (id: string) =>
  localStorage.setItem('gfu_member', JSON.stringify({ value: { memberId: id }, exp: Date.now() + DAY }));
const grant = (id: string) => ({ id, title: 'Grant ' + id, type: 'grant' as const, url: '/grant/' + id });
const route = (resume: boolean) =>
  ({ snapshot: { queryParamMap: convertToParamMap(resume ? { resume: '1' } : {}) } }) as ActivatedRoute;
const work = { url: '/latest', detail: 'Texas', note: 'Page 3', state: { page: 3 } };

describe('ActivityService', () => {
  const create = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
    return TestBed.inject(ActivityService);
  };
  const recentIds = (s: ActivityService) => s.recent().map((r) => r.id);

  beforeEach(() => {
    localStorage.clear();
    login('36');
  });
  afterAll(() => localStorage.clear());

  it('keeps the latest 20, newest first, without duplicates', () => {
    const s = create();
    for (let i = 1; i <= 25; i++) s.viewed(grant(String(i)));
    expect(s.recent().length).toBe(20);
    s.viewed(grant('10'));
    expect(recentIds(s)[0]).toBe('10');
    expect(recentIds(s).filter((x) => x === '10').length).toBe(1);
    expect(recentIds(create())).toEqual(recentIds(s));
  });

  it('drops records older than 30 days, broken records and outside links', () => {
    const now = Date.now();
    localStorage.setItem(
      ACTIVITY_PREFIX + 'recent_36',
      JSON.stringify([
        { ...grant('ok'), viewedAt: now - 29 * DAY },
        { ...grant('old'), viewedAt: now - 31 * DAY },
        { ...grant('bad'), url: '//evil.com', viewedAt: now },
        { ...grant('type'), type: 'constructor', viewedAt: now },
        null,
        'x',
      ]),
    );
    localStorage.setItem(ACTIVITY_PREFIX + 'work_36', '{broken');
    const s = create();
    expect(recentIds(s)).toEqual(['ok']);
    expect(s.work()).toEqual([]);
  });

  it('stores only the five basic fields', () => {
    const s = create();
    s.viewed({ ...grant('1'), token: 'secret' } as any);
    const saved = JSON.parse(localStorage.getItem(ACTIVITY_PREFIX + 'recent_36')!);
    expect(Object.keys(saved[0]).sort()).toEqual(['id', 'title', 'type', 'url', 'viewedAt']);
  });

  it('keeps members apart and does not write for a page opened by another member', () => {
    create().viewed(grant('1'));
    login('77');
    const other = create();
    expect(other.recent()).toEqual([]);
    other.viewed(grant('2'));

    login('36'); // doosre tab me account badla
    other.viewed(grant('3'));
    expect(recentIds(other)).toEqual(['1']);
  });

  it('undoes remove, clear and dismiss, but not for another member', () => {
    const s = create();
    const start = Date.now();
    const clock = spyOn(Date, 'now').and.returnValue(start);
    s.viewed(grant('1'));
    clock.and.returnValue(start + 1000);
    s.viewed(grant('2'));
    const before = s.recent();
    s.removeRecent(before[0]);
    s.undo()!.run();
    expect(s.recent()).toEqual(before);
    s.clearRecent();
    expect(s.recent()).toEqual([]);
    s.undo()!.run();
    expect(s.recent()).toEqual(before);

    s.remember('latest', work);
    const cards = s.work();
    s.dismiss(cards[0]);
    expect(s.work()).toEqual([]);
    s.undo()!.run();
    expect(s.work()).toEqual(cards);

    s.clearRecent();
    login('77');
    s.viewed(grant('9'));
    expect(s.undo()).toBeNull();
  });

  it('saves nothing without a login', () => {
    localStorage.clear();
    create().viewed(grant('1'));
    expect(localStorage.length).toBe(0);
  });

  it('gives the state back only with ?resume=1, also after a reload', () => {
    const s = create();
    s.remember('latest', work);
    expect(s.resume('latest', route(false))).toBeNull();
    expect(s.resume('latest', route(true))).toEqual({ page: 3 });
    window.dispatchEvent(new Event('pagehide'));
    expect(create().resume('latest', route(true))).toEqual({ page: 3 });
  });

  it('keeps the history on logout but clears the session', () => {
    const s = create();
    s.viewed(grant('1'));
    s.remember('latest', work);
    (TestBed.inject(Auth) as any).clear();
    expect(localStorage.getItem('gfu_member')).toBeNull();
    expect(localStorage.getItem(ACTIVITY_PREFIX + 'recent_36')).toContain('Grant 1');
    expect(localStorage.getItem(ACTIVITY_PREFIX + 'work_36')).toContain('Texas');
    s.viewed(grant('2'));
    expect(s.recent()).toEqual([]);
  });

  it('keeps working in memory when storage is full', () => {
    const s = create();
    spyOn(Storage.prototype, 'setItem').and.throwError('QuotaExceededError');
    s.viewed(grant('1'));
    s.viewed(grant('2'));
    expect(recentIds(s)).toEqual(['2', '1']);
  });
});
