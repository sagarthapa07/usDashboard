import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';

import { environment } from '../../environments/environment';
import { Auth } from './auth';

// exp = abhi se itne second baad
const jwt = (seconds: number, id = 'a') =>
  `x.${btoa(JSON.stringify({ id, exp: Math.floor(Date.now() / 1000) + seconds }))}.y`;

const saveSession = (token: string) =>
  localStorage.setItem('gfu_token', JSON.stringify({ value: token, exp: Date.now() + 1e8 }));

describe('Auth', () => {
  let logout: jasmine.Spy;
  let api: jasmine.Spy;
  const urls = () => api.calls.allArgs().map(([url]) => url as string);
  const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  const html = () => Promise.resolve(new Response('<!doctype html><html></html>', { status: 200 }));

  const create = (): Auth => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const auth = TestBed.inject(Auth);
    logout = spyOn(auth, 'logout').and.resolveTo();
    return auth;
  };

  beforeEach(() => {
    localStorage.clear();
    api = spyOn(window, 'fetch');
    spyOn(console, 'error');
  });
  afterEach(() => localStorage.clear());

  it('does not refresh a token that is still valid', async () => {
    const token = jwt(600);
    saveSession(token);
    expect(await create().getFreshToken()).toBe(token);
    expect(api).not.toHaveBeenCalled();
  });

  it('refreshes on the same API as login, with cookies, once for parallel calls', async () => {
    const fresh = jwt(600, 'b');
    const old = jwt(5);
    saveSession(old);
    api.and.callFake(() => json({ status: 200, successCode: 1, jwtToken: fresh }));
    const auth = create();

    expect(await Promise.all([auth.getFreshToken(), auth.getFreshToken()])).toEqual([fresh, fresh]);
    expect(auth.getToken()).toBe(fresh);
    expect(urls()).toEqual(['/webapi/api/Member/RefreshToken']);
    const options = api.calls.mostRecent().args[1];
    expect(options).toEqual(jasmine.objectContaining({ method: 'GET', credentials: 'include' }));
    expect(options.headers.Authorization).toBe(`Bearer ${old}`); // live website jaisa
    expect(logout).not.toHaveBeenCalled();
  });

  it('login and refresh go straight to the API when the local proxy is not running', async () => {
    const direct = (url: string) => url.startsWith(environment.web);
    api.and.callFake((url: string) => (direct(url) ? json({ successCode: 1, jwtToken: jwt(5) }) : html()));
    const auth = create();
    await auth.login('a@example.com', 'x');
    expect(urls()).toEqual(['/webapi/api/Member/AuthenticateMember', `${environment.web}/Member/AuthenticateMember`]);
    expect(JSON.parse(api.calls.mostRecent().args[1].body).clientIP).toBeTruthy();

    api.and.callFake((url: string) =>
      direct(url) ? json({ successCode: 1, jwtToken: jwt(600, 'c') }) : Promise.resolve(new Response('', { status: 404 })),
    );
    expect(await auth.getFreshToken()).toContain('x.');
    expect(urls().at(-1)).toBe(`${environment.web}/Member/RefreshToken`);
    expect(logout).not.toHaveBeenCalled();
  });

  it('a wrong password is sent only once', async () => {
    api.and.callFake(() => json({ message: 'Wrong password' }, 401));
    await expectAsync(create().login('a@example.com', 'x')).toBeRejectedWithError('Wrong password');
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('logs out only when the server says the session is over', async () => {
    saveSession(jwt(-5));
    const auth = create();

    api.and.callFake(() => Promise.reject(new TypeError('Failed to fetch')));
    await auth.getFreshToken();
    api.and.callFake(() => json({ message: 'down' }, 503));
    await auth.getFreshToken();
    api.and.callFake(html);
    await auth.getFreshToken();
    expect(logout).not.toHaveBeenCalled();

    api.and.callFake(() => json({ status: 200, successCode: 0, message: '', jwtToken: '' }));
    await auth.getFreshToken();
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
