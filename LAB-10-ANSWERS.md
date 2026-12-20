# Lab 10B and Lab 10C: answers

## Lab 10B: Connect the Angular students page to the API

### Question 1: `data` and `meta`
`data` holds the students of the current page (an array of at most `per_page` students).
`meta` describes the paging: `meta.last_page` tells the page how many pages exist,
`meta.total` how many students match in all, and `meta.current_page` which page this is.
`StudentService` turns them into our own names: `items`, `total`, `page`, `lastPage`.

### Question 2: Browser headers that Postman does not send
The browser adds `Origin: http://localhost:4200` (the request goes to another origin, port 8000),
`Referer`, `Sec-Fetch-Mode` / `Sec-Fetch-Site` / `Sec-Fetch-Dest`, `sec-ch-ua*` client hints
and its own `User-Agent` and `Accept-Language`. Postman sends none of the `Origin` / `Sec-Fetch-*`
headers. Because of `Origin`, Laravel has to answer with `Access-Control-Allow-Origin`, or the
browser blocks the answer (CORS). Postman does not enforce CORS at all.

### Question 3: Why `debounceTime` and `switchMap`?
- **Without `debounceTime`** every key press changes the query, so typing "maya" shows four
  requests in the Network tab (`search=m`, `ma`, `may`, `maya`). With it there is one request,
  300 ms after the last key.
- **Without `switchMap`** (for example with `mergeMap`) all of those requests stay alive. Their
  answers can arrive in any order, so a slow answer for `ma` could overwrite the answer for `maya`.
  With `switchMap` the Network tab shows the older requests as *(canceled)* and only the newest
  answer reaches the page.

### Question 4: Why the faculty dropdown cannot be built from the loaded students any more
The page only holds ONE page (6 students). A faculty that only appears on page 3 would be missing
from the dropdown, and after choosing a faculty the list would shrink to that one faculty. So the
dropdown loops over the fixed `FACULTIES` list, which matches `Student::FACULTIES` in Laravel.

### Step 5 observations
- Clicking page 3 and then changing the faculty sends `page=1`: every filter or sort change starts again at page 1.
- With `php artisan serve` stopped, the page shows "We could not load the students. Please try again."
  instead of a blank screen. After Laravel is back, choosing a faculty recovers the page, because
  `catchError` is inside `switchMap`.

### Reflection questions
1. `debounceTime` stops a request on every key press (it waits until typing stops).
   `switchMap` cancels the previous request, so a stale answer can never overwrite a newer one.
2. If `catchError` sits after `switchMap`, the first error completes the outer stream:
   later queries are never sent and the page never loads again. Inside `switchMap` only the one
   failed request is replaced by `of(null)`, and the outer stream keeps listening.
3. Page 5 of the old results may not exist for the new filter (e.g. only 1 page of Design students),
   so the user would see an empty page. The first page of the new result is what the user expects.
4. The page only holds one page of students, so a list built from them misses faculties (see Q4).
5. The page unit test checks **what the page asks for** (`getStudents` is called with the right
   `StudentQuery`) and how it shows a fake answer, with no HTTP. The Postman collection checks
   **what Laravel answers**: status codes, JSON shape, filtering, sorting and paging on the real server.

---

## Lab 10C: Authentication with Laravel Sanctum

### Question 1: Why store a hash?
If the database leaks (backup, SQL injection, a curious admin), the attacker gets only bcrypt
hashes, not passwords that people re-use on other sites. A hash is one-way: the text cannot be
computed back from it. The server can still check a login: `Auth::attempt` hashes the typed
password with the same salt and cost that are stored inside the `$2y$12$...` value
(`Hash::check`) and compares the results. bcrypt is deliberately slow, so guessing is expensive.

### Question 2: Public and protected routes
- **Public:** `POST /api/auth/login`, `GET /api/students`, `GET /api/students/{id}`
  (and `GET /sanctum/csrf-cookie`).
- **Protected (`auth:sanctum`):** `GET /api/auth/me`, `POST /api/auth/logout`,
  `POST /api/students`, `PUT/PATCH /api/students/{id}`, `DELETE /api/students/{id}`,
  `POST /api/students/{id}/photo`.

A visitor gets **401 Unauthorized**. It is not 403 because the server does not know who the
visitor is: authentication failed. 403 means "I know who you are, and you are not allowed",
which is an authorization decision.

### Question 3: The `Set-Cookie` headers of A4
A4 answers with two cookies, roughly:

```
Set-Cookie: XSRF-TOKEN=eyJpdiI6...; expires=...; Max-Age=7200; path=/; samesite=lax
Set-Cookie: laravel_session=eyJpdiI6...; expires=...; Max-Age=7200; path=/; httponly; samesite=lax
```

The **`HttpOnly`** attribute stops JavaScript from reading `laravel_session`.
`XSRF-TOKEN` is not HttpOnly on purpose: the frontend must read it and copy it into the
`X-XSRF-TOKEN` header. That is the whole CSRF defence: a page on another site cannot read our
cookies, so it cannot build that header, even though the browser would send the cookie itself.

### Question 4: Can a signed-in student delete another student?
Yes. The routes only check that *somebody* is signed in (`auth:sanctum`). That is
authentication; the missing check is **authorization**. A rule that stops it: a
`StudentPolicy` whose `update` and `delete` return `$user->student_id === $student->id`,
and `$this->authorize('update', $student)` / `$this->authorize('delete', $student)` in the
controller. Another student then gets **403 Forbidden**. (An admin role could be allowed everything.)

### Question 5: Is a session cookie compatible with REST?
Strictly, REST says each request carries everything the server needs, and a session stored on the
server is state. In practice the session is treated like any other resource the server keeps (like
the students table): each request still carries its own credential (the cookie), so it is a
pragmatic, widely used compromise. A JWT is closer to the REST idea: the token itself contains the
claims (user id, expiry) and a signature, so the server only verifies the signature and keeps no
session at all. The price is that a JWT cannot easily be revoked before it expires.

### Question 6: `document.cookie` shows `XSRF-TOKEN` but not `laravel_session`
`laravel_session` has the `HttpOnly` flag, so the browser hides it from JavaScript.
`XSRF-TOKEN` must be readable so Angular can copy it into the header.
An injected script could steal `XSRF-TOKEN`, but that token alone is useless on another
machine, because it is not a session. It **cannot** steal `laravel_session`. It can, however,
still send requests *from the victim's page* while the victim is signed in (the browser adds
the cookie), so HttpOnly limits the damage of XSS but does not prevent it.

### Step 10: Cookie session or JWT?

| | Session cookie (Sanctum SPA, this app) | JWT |
|---|---|---|
| Client holds | A random session id; the data is on the server | A signed token that contains the claims |
| Kept in | HttpOnly cookie, invisible to JavaScript | Usually `localStorage` or memory |
| Sent by | The browser, automatically | Our code (`Authorization: Bearer ...` via an interceptor) |
| XSS can steal it? | No (HttpOnly) | Yes, if it sits in `localStorage` |
| CSRF possible? | Yes, so Laravel requires the `X-XSRF-TOKEN` header | Not by default: the browser does not add the header |
| Server state | Sessions store (`file` / `database`) | None, only the signature is checked |
| Logout / revoke | Delete the session: instant | Valid until it expires, unless a blocklist is kept |
| Works for | Our own SPA on the same site | Mobile apps, other servers, third-party clients |
| In Laravel | Sanctum SPA mode, built in | A package (e.g. `php-open-source-saver/jwt-auth`) |

1. **Why is a session cookie the better fit for this app?** The Angular app and the API are one
   project served from one site (through the proxy in development), so the browser can carry an
   HttpOnly cookie for us. The session id is invisible to scripts, logging out deletes the session
   immediately, and Sanctum gives it to us without extra packages. The CSRF risk that cookies bring
   is already handled by Laravel's `XSRF-TOKEN` / `X-XSRF-TOKEN` check.
2. **A mobile app and a partner server must also call the API.** Those clients are not browsers on
   our site, so cookies and CSRF do not fit them. I would add token authentication for them:
   Sanctum API tokens (revocable, stored hashed in `personal_access_tokens`) or JWTs with short
   lifetimes and refresh tokens. The Angular app can stay on cookie sessions, since Sanctum
   supports both at once, so nothing has to change there. If we moved Angular to tokens too, it
   would need an HTTP interceptor that adds `Authorization: Bearer <token>`, somewhere to keep the
   token, and it would no longer need the CSRF call or `withCredentials`.
3. **A student's laptop is stolen while they are signed in.** With sessions we delete that user's
   sessions on the server (or the user logs out elsewhere / changes the password), and the thief's
   cookie stops working on the very next request. With a JWT the token stays valid until it expires,
   so the thief keeps access for the rest of its lifetime, unless we keep a blocklist or rotate the
   signing key. That is why JWTs need short lifetimes and refresh tokens.
4. **XSS or CSRF?** With session cookies, **CSRF** is the bigger worry because the browser sends the
   cookie automatically; the CSRF token (plus `SameSite=Lax`) stops it, and HttpOnly limits XSS to
   acting inside the page. With a JWT in `localStorage`, **XSS** is the bigger worry because any
   injected script can read and send away the token; output escaping (Angular does this), a strict
   Content Security Policy, and keeping the token in memory with short lifetimes reduce it. CSRF is
   not an issue because the browser never adds the `Authorization` header by itself.

### Reflection questions
1. **Authentication** answers "who are you?" (fails with **401**); **authorization** answers
   "are you allowed to do this?" (fails with **403**).
2. The browser attaches cookies automatically to every request to our API, even one started by a
   page on another site, so the server needs proof that our own app sent it (the token that only our
   page can read). A Bearer token is only sent when our code adds the header, which another site
   cannot do.
3. It has the `HttpOnly` flag. That does not make the app immune to XSS: an injected script cannot
   steal the session, but it can still act as the user from inside the page while they are signed in.
4. `auth:sanctum` is route middleware: it runs **before** the controller, finds the user from the
   session cookie (for requests from a stateful domain) or from a Bearer token, and answers 401 if
   there is none, so the controller never runs.
5. Angular adds `X-XSRF-TOKEN` only for relative (same-origin) URLs. Proxying `/api` and `/sanctum`
   through the dev server puts the app and the API on one origin (`localhost:4200`), so the cookie and
   the header work, and CORS disappears.
6. The server keeps no record of the tokens it issued; any token with a valid signature and a future
   expiry is accepted. To revoke one early you need a blocklist (state again) or a new signing key,
   which logs everyone out.
7. A 401 is the only way the frontend learns "nobody is signed in" (the session cookie is HttpOnly,
   so Angular cannot inspect it). On a reload the `authGuard` calls `checkSession()`
   (`GET /api/auth/me`): 200 means the user stays on `/profile`, 401 makes `AuthService` clear the
   user and the guard redirects to `/login`.

### Optional challenge answers
- **Throttle the login** (`throttle:5,1`): the sixth wrong password in a minute gets **429 Too Many Requests**.
- **Session lifetime** (`SESSION_LIFETIME`, in minutes): when it expires `/api/auth/me` answers 401,
  so the next guarded navigation or reload sends the user to `/login`; a write answers 401 too.
