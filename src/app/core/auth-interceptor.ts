import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environments';
import { Auth } from './auth';

// Token sirf apne backend ko jaayega (third-party URL par nahi)
const OWN_HOSTS = [environment.web, environment.apiUrl, environment.core];

// Login / refresh / revoke par token ya retry nahi chahiye (infinite loop se bachne ke liye)
const isAuthCall = (url: string) => url.startsWith(environment.accountsUrl);
const isOwnApi = (url: string) => OWN_HOSTS.some((h) => !!h && url.startsWith(h));

// In APIs ka 401 "token expire" nahi, "galat password" hota hai: refresh / logout nahi karna
const NO_REFRESH = ['/Member/ResetPassword'];
const skipRefresh = (url: string) => NO_REFRESH.some((p) => url.includes(p));

const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);

  if (isAuthCall(req.url) || !isOwnApi(req.url)) return next(req);

  const token = auth.getToken();
  const outgoing = token ? withToken(req, token) : req;

  return next(outgoing).pipe(
    catchError((err: unknown) => {
      // Sirf 401 par, aur sirf tab jab token bheja gaya tha
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || !token) {
        return throwError(() => err);
      }

      // Change password ka 401: error page tak jaane do, logout nahi
      if (skipRefresh(req.url)) return throwError(() => err);

      // Parallel 401s par Auth.refresh() ek hi request bhejta hai
      return from(auth.refreshSession()).pipe(
        switchMap((newToken) => next(withToken(req, newToken))),
      );
    }),
  );
};