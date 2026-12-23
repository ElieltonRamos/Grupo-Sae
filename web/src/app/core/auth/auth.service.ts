import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'gruposae.token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly session = signal(this.isBrowser ? localStorage.getItem(TOKEN_KEY) : null);

  readonly token = this.session.asReadonly();

  login(email: string, password: string): Observable<{ accessToken: string }> {
    return this.http
      .post<{ accessToken: string }>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap(({ accessToken }) => this.store(accessToken)));
  }

  logout(): void {
    this.store(null);
  }

  isAuthenticated(): boolean {
    const token = this.session();
    if (!token) return false;

    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const { exp } = JSON.parse(atob(payload)) as { exp: number };
      return exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  private store(token: string | null): void {
    this.session.set(token);
    if (!this.isBrowser) return;

    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }
}