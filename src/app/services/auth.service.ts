import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginPayload, User } from '../models/auth.model';

export type { LoginPayload, User } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly options = { withCredentials: true, transferCache: false };
  // LAB 9B: a SEPARATE flag from useMockApi. useMockApi also switches staff,
  // and staff has no Laravel endpoint yet.
  private readonly baseUrl = environment.useMockAuth ? '/mock-api' : `${environment.apiUrl}/auth`;
  private readonly _currentUser = signal<User | null>(null);
  private sessionCheck?: Observable<User>;
  private sessionVersion = 0;

  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this._currentUser() !== null);

  login(credentials: LoginPayload): Observable<User> {
    // LAB 9B: Laravel Sanctum wants a CSRF cookie BEFORE the first POST.
    // GET /sanctum/csrf-cookie answers with a Set-Cookie header called
    // XSRF-TOKEN. Angular then copies that cookie into an X-XSRF-TOKEN
    // header on every POST by itself (for relative URLs like /api/...).
    // The mock server needs none of this, so we skip the call there.
    const csrf$: Observable<unknown> = environment.useMockAuth
      ? of(null)
      : this.http.get('/sanctum/csrf-cookie', { withCredentials: true });

    return csrf$.pipe(
      switchMap(() =>
        // IMPORTANT: withCredentials lets the browser store the HttpOnly cookie.
        this.http.post<User>(`${this.baseUrl}/login`, credentials, this.options),
      ),
      tap((user) => {
        this.sessionVersion++;
        this._currentUser.set(user);
      }),
    );
  }

  checkSession(): Observable<User> {
    if (!this.sessionCheck) {
      const version = this.sessionVersion;
      this.sessionCheck = this.http.get<User>(`${this.baseUrl}/me`, this.options).pipe(
        tap((user) => {
          if (version === this.sessionVersion) {
            this._currentUser.set(user);
          }
        }),
        catchError((error: unknown) => {
          if (version === this.sessionVersion) {
            this._currentUser.set(null);
          }
          return throwError(() => error);
        }),
        finalize(() => (this.sessionCheck = undefined)),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
    }
    return this.sessionCheck;
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/logout`, {}, this.options).pipe(
      tap(() => {
        this.sessionVersion++;
        this._currentUser.set(null);
      }),
    );
  }
}
