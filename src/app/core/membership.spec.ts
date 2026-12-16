import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';

import { Api } from './api';
import { Auth } from './auth';
import { activeMemberGuard } from './auth-guard-guard';
import { Membership, isExpired } from './membership';

describe('Membership lock', () => {
  let api: any;
  const member = (expiryDate: string, extendedExpiryDate = '') =>
    of({ successCode: 1, registeredMember: { expiryDate, extendedExpiryDate } });
  const run = (url: string) =>
    TestBed.runInInjectionContext(() =>
      activeMemberGuard({} as any, { url } as any),
    ) as Promise<any>;

  beforeEach(() => {
    localStorage.removeItem('gfu_locked');
    api = {
      getMemberByEmail: jasmine.createSpy().and.returnValue(member('2020-01-01')),
      getMemberById: jasmine.createSpy().and.returnValue(of(null)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: Api, useValue: api },
        {
          provide: Auth,
          useValue: {
            isLoggedIn: () => true,
            getMemberId: () => 1,
            getMember: () => ({ email: 'a@example.com' }),
            getUser: () => null,
          },
        },
      ],
    });
  });
  afterEach(() => localStorage.removeItem('gfu_locked'));

  it('redirects an expired member even before Dashboard was opened', async () => {
    for (const url of ['/search?q=x', '/latest', '/grant/abc', '/compare']) {
      const res = await run(url);
      expect(TestBed.inject(Router).serializeUrl(res)).toBe('/dashboard');
    }
    expect(api.getMemberByEmail).toHaveBeenCalledTimes(1);
  });

  it('keeps dashboard, payment and invoices open', async () => {
    for (const url of ['/dashboard', '/update-payment?x=1', '/my-invoices', '/invoice/5']) {
      expect(await run(url)).toBe(true);
    }
  });

  it('lets an active or extended member through', async () => {
    api.getMemberByEmail.and.returnValue(member('2020-01-01', '2999-01-01'));
    expect(await run('/latest')).toBe(true);
  });

  it('falls back to GetMemberById', async () => {
    api.getMemberByEmail.and.returnValue(throwError(() => new Error('x')));
    api.getMemberById.and.returnValue(
      of({ successCode: 1, memberSessionData: { expiry: '2020-01-01' } }),
    );
    expect(await run('/latest')).not.toBe(true);
  });

  it('does not block when the status cannot be loaded', async () => {
    api.getMemberByEmail.and.returnValue(throwError(() => new Error('x')));
    api.getMemberById.and.returnValue(throwError(() => new Error('x')));
    expect(await run('/latest')).toBe(true);
  });

  it('does not hang when the API never answers', async () => {
    jasmine.clock().install();
    try {
      api.getMemberByEmail.and.returnValue(NEVER);
      const res = run('/latest');
      jasmine.clock().tick(8001);
      expect(await res).toBe(true);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('unlocks after renewal', async () => {
    const m = TestBed.inject(Membership);
    m.setLock(true);
    expect(await run('/latest')).not.toBe(true);
    m.setLock(false);
    expect(await run('/latest')).toBe(true);
  });

  it('returns null without a valid date', () => expect(isExpired(['', null])).toBeNull());
});
