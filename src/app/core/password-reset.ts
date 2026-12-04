import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environments';

export interface ForgotPasswordRequest {
  emailId: string;
  password: string;
  clientIP: string;
  refURL: string;
}

export interface ForgotPasswordResponse {
  status: number;
  message: string;
  successCode: number; // 0 = failed (jaise "x is not registered")
}

const DEFAULT_ERROR = 'Unable to send the reset link. Please try again.';

@Injectable({ providedIn: 'root' })
export class PasswordReset {
  constructor(private http: HttpClient) {}

  // Reset link email par bhejta hai. Fail hone par English message ke saath Error throw karta hai.
  async sendLink(email: string): Promise<void> {
    const body: ForgotPasswordRequest = {
      emailId: email,
      password: '',
      clientIP: '',
      // Email ke link par user isi page par aayega (is route ko app me banana hoga)
      refURL: `${window.location.origin}/reset-password`,
    };

    let res: ForgotPasswordResponse;
    try {
      res = await firstValueFrom(
        this.http.post<ForgotPasswordResponse>(`${environment.web}/Member/ForgotPassword`, body),
      );
    } catch (e) {
      throw new Error(this.httpErrorMessage(e));
    }

    // Backend HTTP 200 hi deta hai, asli result successCode me hota hai
    if (!res || res.successCode === 0) {
      throw new Error(res?.message || DEFAULT_ERROR);
    }
  }

  private httpErrorMessage(e: unknown): string {
    if (!(e instanceof HttpErrorResponse)) return DEFAULT_ERROR;

    if (e.status === 0) {
      return 'Unable to reach the server. Please check your internet connection and try again.';
    }
    if (e.status === 429) return 'Too many attempts. Please wait a moment and try again.';
    if (e.status >= 500) return 'Something went wrong on our side. Please try again later.';

    const msg = e.error?.message;
    return typeof msg === 'string' && msg ? msg : DEFAULT_ERROR;
  }
}