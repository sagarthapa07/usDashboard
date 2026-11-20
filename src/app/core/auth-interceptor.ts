import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, catchError, from, of, switchMap, throwError } from 'rxjs';
import { Auth } from './auth';
import { environment } from '../../environments/environments';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  // Token sirf apni APIs ko bhejna hai
  private readonly apiUrls = [environment.apiUrl, environment.web, environment.core].filter(
    Boolean,
  ) as string[];

  constructor(private auth: Auth) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!this.apiUrls.some((base) => req.url.startsWith(base))) {
      return next.handle(req);
    }

    const sentToken = this.auth.getToken();

    return next.handle(this.withToken(req, sentToken)).pipe(
      catchError((err) => {
        const is401 = err instanceof HttpErrorResponse && err.status === 401;
        if (!is401 || !sentToken) return throwError(() => err);

        // Kisi aur request ne token pehle hi badal diya ho to refresh dobara nahi, seedha retry
        const current = this.auth.getToken();
        const token$ =
          current && current !== sentToken ? of(current) : from(this.auth.refreshSession());

        return token$.pipe(switchMap((token) => next.handle(this.withToken(req, token))));
      }),
    );
  }

  private withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
    return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  }
}