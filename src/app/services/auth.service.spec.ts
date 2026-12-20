/* =====================================================================
   FILE: src/app/services/auth.service.spec.ts
   LEVEL: UNIT test of a service that makes HTTP calls (Lab 8 pattern).
   WHAT: Lab 9B changed AuthService, so its spec changes too:
         login now makes TWO requests (CSRF cookie first, then the login),
         and the URLs come from environment.apiUrl instead of /mock-api.
   ===================================================================== */
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { AuthService, User } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  const maya: User = { studentId: 1, name: 'Maya Hassan' };
  const credentials = { email: 'mock.user@student.giu-uni.de', password: 'password123', remember: true };
  const api = `${environment.apiUrl}/auth`;

  // The two requests of a login, in order. Used by several tests.
  function completeLogin(user: User = maya): void {
    http.expectOne('/sanctum/csrf-cookie').flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne(`${api}/login`).flush(user);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts signed out', () => {
    expect(auth.currentUser()).toBeNull();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('asks for the CSRF cookie first, and only then sends the login', () => {
    auth.login(credentials).subscribe();

    // Only the cookie request exists at this moment. The login waits for it.
    const csrf = http.expectOne('/sanctum/csrf-cookie');
    expect(csrf.request.method).toBe('GET');
    expect(csrf.request.withCredentials).toBe(true);
    http.expectNone(`${api}/login`);

    csrf.flush(null, { status: 204, statusText: 'No Content' });

    const login = http.expectOne(`${api}/login`);
    expect(login.request.method).toBe('POST');
    expect(login.request.body).toEqual(credentials);
    expect(login.request.withCredentials).toBe(true);
    login.flush(maya);

    expect(auth.currentUser()).toEqual(maya);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('stays signed out when Laravel rejects the password (422)', () => {
    let message = '';
    auth.login(credentials).subscribe({ error: (err) => (message = err.error.message) });

    http.expectOne('/sanctum/csrf-cookie').flush(null, { status: 204, statusText: 'No Content' });
    http
      .expectOne(`${api}/login`)
      .flush(
        { message: 'Wrong username or password' },
        { status: 422, statusText: 'Unprocessable Content' },
      );

    expect(message).toBe('Wrong username or password');
    expect(auth.currentUser()).toBeNull();
  });

  it('checkSession signs the user out when the session is no longer valid (401)', () => {
    auth.login(credentials).subscribe();
    completeLogin();
    expect(auth.isLoggedIn()).toBe(true);

    auth.checkSession().subscribe({ error: () => {} });
    http.expectOne(`${api}/me`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.currentUser()).toBeNull();
  });

  it('logout clears the user only after the server answers', () => {
    auth.login(credentials).subscribe();
    completeLogin();

    auth.logout().subscribe();
    const req = http.expectOne(`${api}/logout`);
    expect(req.request.method).toBe('POST');
    expect(auth.isLoggedIn()).toBe(true); // still signed in until the server confirms
    req.flush(null);

    expect(auth.isLoggedIn()).toBe(false);
  });
});
