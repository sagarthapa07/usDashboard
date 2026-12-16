  import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
  import { inject } from '@angular/core';
  import { catchError, from, switchMap, throwError } from 'rxjs';
  import { environment } from '../../environments/environment';
  import { Auth } from './auth';

  // Token sirf apne backend ko jaayega (third-party URL par nahi)
  const OWN_HOSTS = [environment.web, environment.apiUrl, environment.core];

  // Login / revoke par token nahi lagana
  const AUTH_PATHS = ['/Member/AuthenticateMember'];

  const isAuthCall = (url: string) =>
    url.startsWith(environment.accountsUrl) || AUTH_PATHS.some((p) => url.includes(p));
  const isOwnApi = (url: string) => OWN_HOSTS.some((h) => !!h && url.startsWith(h));

  // In APIs ka 401 "token expire" nahi, "galat password" hota hai: refresh / logout nahi karna
  const NO_REFRESH = ['/Member/ResetPassword'];
  const skipRefresh = (url: string) => NO_REFRESH.some((p) => url.includes(p));

  const withToken = (req: HttpRequest<unknown>, token: string) =>
    req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

  export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(Auth);

    if (isAuthCall(req.url) || !isOwnApi(req.url)) return next(req);

    // Request se pehle token expire hone wala ho to pehle refresh
    return from(auth.getFreshToken()).pipe(
      switchMap((token) => {
        const outgoing = token ? withToken(req, token) : req;

        return next(outgoing).pipe(
          catchError((err: unknown) => {
            if (!(err instanceof HttpErrorResponse) || err.status !== 401 || !token) {
              return throwError(() => err);
            }

            if (skipRefresh(req.url)) return throwError(() => err);

            // 401 aaya: refresh karo aur wahi request dobara bhejo.
            // Refresh fail hua to auth.refreshSession khud logout (+ debugger) kar dega.
            return from(auth.refreshSession(token)).pipe(
              switchMap((newToken) =>
                next(withToken(req, newToken)).pipe(
                  catchError((err2: unknown) => {
                    if (err2 instanceof HttpErrorResponse && err2.status === 401) {
                      auth.report401(req.url, { status: err2.status, body: err2.error });
                    }
                    return throwError(() => err2);
                  }),
                ),
              ),
            );
          }),
        );
      }),
    );
  };