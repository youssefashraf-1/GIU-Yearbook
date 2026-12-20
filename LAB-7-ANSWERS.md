# Lab 7: Client-Side Storage and Angular Forms — Answers

## The experiment

|                                       | Cookie                         | Session storage          | Local storage        |
| ------------------------------------- | ------------------------------ | ------------------------ | -------------------- |
| Still there after a reload?           | Yes (until `max-age` = 300 s)  | Yes                      | Yes                  |
| Still there in a new tab?             | Yes                            | No (one tab only)        | Yes                  |
| Sent to the server in request headers? | Yes (`Cookie: demo=hello`)     | No                       | No                   |

## Questions from the lab

### Question 1: Which was sent to the server, which stayed in the browser? Which one for "who is logged in"?

Only the cookie was sent, in the `Cookie` request header. Session storage and local storage stayed in the browser. "Who is logged in" belongs in a cookie, because the server must know who is asking on every request, and the browser attaches the cookie automatically. The server can also make it `HttpOnly`, so page scripts cannot read or steal it. A token in local storage would have to be added by our own code and could be read by any injected script.

### Question 2: Why is `_currentUser` private? What could another component do with `set`?

Only `AuthService` should decide who is signed in, and it does that only after the server confirmed it (`login`, `checkSession`, `logout`). If the signal were public, any component could call `currentUser.set({ studentId: 99, … })`: the header would say "My Profile", the guard would let the visitor in without asking the server, and the app would show or edit another student's data. Exposing `asReadonly()` gives everyone the value but keeps the writing in one place, the same pattern as `SavedService` in Lab 6.

### Question 3: `touched` vs `dirty`. Why show errors only when touched?

`dirty` means the value was changed by the user. `touched` means the user focused the field and then left it (blur), even without typing. We show errors only after `touched` so an empty form that the student has not reached yet is not covered in red. The error appears once they leave the field, or when they press Sign in (`markAllAsTouched()`).

### Question 4: `document.cookie` was empty, yet the cookie exists. Who can read it, and why is that good?

The cookie is `HttpOnly`. The browser stores it and sends it, and the server reads it, but JavaScript on the page cannot. If an attacker ever manages to run a script on the page (XSS), it still cannot read the session id and send it elsewhere. A login cookie is exactly the secret such a script would want.

### Question 5: The server answers a wrong password with 500, a real API with 401. Why does the page still work?

The `error` callback runs for every non-2xx status, and the page shows `err.error?.message`, the text the server sent ("Wrong username or password"). It never checks the status number, so 500, 401 or (Laravel in Lab 10C) 422 all show the same message. If the body has no message, the fallback text "Something went wrong" is shown.

### Question 6: After a reload the signal is empty but the user is still signed in. Where is the truth?

The truth is the session cookie and the session the server keeps for it. The signal is only a copy in memory, so the UI (header, guard, profile) can react instantly without asking the server each time. A reload wipes memory, so `app.ts` calls `checkSession()` (`GET /me`) after the first render, and the server refills the signal from the cookie.

### Question 7: Why is the student's id part of the key?

The key is `giu:story-draft:<studentId>`. On a shared lab computer, if the key were just `story-draft`, the next student who signs in on the same browser would get the previous student's draft restored into their own form, and saving would overwrite it. With the id, each student only sees their own draft.

### Question 8: Why not just write `{{ form.value.quote }}`?

A form is a plain object. Changing it does not notify anyone, so a template that reads `form.value.quote` is not told to update and the preview would show stale text. A signal tracks who reads it and tells them when it changes. `toSignal(form.valueChanges…)` turns the form's change events into a signal, so the counter and the preview card are redrawn on every keystroke.

### Question 9: Where would a draft in session storage have been different?

Session storage belongs to one tab and is deleted when that tab closes. The student would lose the draft as soon as they closed the tab or the browser, and it would not appear if they opened the profile in a second tab. With local storage the draft survives closing the browser and is shared by all tabs of the same site.

### Question 10: Sign out does not delete the draft. Good idea?

On a personal laptop it is convenient: sign out, sign in tomorrow, and the draft is still there. On a shared lab computer it is a privacy problem: the draft stays readable in DevTools → Local storage for anyone who uses the browser after you, even though nobody else can load it into their own profile (the key contains your id). A safer choice for shared machines is to call `drafts.clear(studentId)` on sign out, or to ask the student whether to keep the draft.

## Step 15: Prove it

1. Second tab: the draft is there (local storage is shared by tabs of the same origin), and the login is still valid (the cookie is shared too).
2. `sessionStorage.setItem('x', '1')` in the first tab does not appear in the second tab's session storage.
3. After Sign out the draft is still in local storage, and it comes back after signing in again.
4. A damaged draft (last `}` deleted): the page opens with the directory quote and no crash. The `try / catch` around `JSON.parse` in `StoryDraftService.load()` returns `null`.

## Take-home: Steps 16 and 17

**Step 16: Publish.**
- **Validation.** **Publish profile** checks the form: the quote is required and at most 160 characters, and the consent box needs `Validators.requiredTrue`. If the check fails, every error is shown, including "Tick the box to publish your profile."
- **Saving.** If the form is valid, `StudentService.updateQuote()` sends `PATCH /api/students/{id}` with `{ quote }`. That route sits behind `auth:sanctum`, so it needs the session cookie and the `X-XSRF-TOKEN` header.
- **Success.** The local draft is deleted (`StoryDraftService.clear()`), the badge turns to **Published**, and the status line says **Published**.
- **Failure.** "Could not publish your profile." appears, and the draft is kept.
- **Save draft** still accepts an unfinished or invalid form.

**Step 17: Leave guard.** `unsavedChangesGuard`, a `CanDeactivateFn` in `src/app/guards/unsaved-changes.guard.ts`, runs before the router leaves `/profile`. It calls the page's `hasUnsavedChanges()`. If there are unsaved changes, it asks "You have unsaved changes. Leave this page and lose them?" and stays on the page if you cancel. Closing or reloading the tab with unsaved changes triggers the browser's own warning through a `beforeunload` listener.

**Tests:**
- `unsaved-changes.guard.spec.ts`: 3 tests.
- `profile-page.spec.ts`: 4 new tests: no consent means no request, publishing clears the draft and shows Published, a server error shows a message, and the unsaved-changes flag the guard reads.
- `story-draft.service.spec.ts` and `student.service.spec.ts`: one new test each, for `clear()` and `updateQuote()`.

## Reflection questions

### 1. Which storage did you use for what, and why?

- **Cookie (HttpOnly) for the login session.** The server needs it on every request, and scripts must not read it.
- **Local storage for the story draft.** Only the browser needs it, it is long (a cookie holds about 4 KB and would be sent on every request), and it must survive closing the browser.
- **Session storage:** not used. Nothing here should disappear when the tab closes.

### 2. What can a cookie do that local storage cannot, and the other way round?

- A cookie is sent to the server automatically, can be `HttpOnly` (hidden from JavaScript), can be set by the server with `Set-Cookie`, and can expire by itself.
- Local storage holds much more data (about 5 MB), is never sent over the network, and can be read and written directly with a simple API.

### 3. Why can JavaScript not read the login cookie, and why is that a feature?

The server sets it with `HttpOnly`. An injected script therefore cannot steal the session id, which limits the damage of an XSS bug.

### 4. Template-driven vs reactive forms. Why reactive?

- **Template-driven forms** (`ngModel`) describe the form in the HTML, and Angular builds the model behind the scenes.
- **Reactive forms** describe it in TypeScript (`FormGroup`, `FormControl`, validators), and the template only connects to it.

We chose reactive because the model is typed (`NonNullableFormBuilder`), the validators sit in one place, `valueChanges` is an observable that converts to a signal, and the form can be filled from code (`patchValue`) and tested without a template.

### 5. Why is a draft allowed to be invalid, but a published profile not?

A draft is unfinished work kept only in the student's browser. Blocking the save would lose their text. A published profile is shown to everybody and stored on the server, so it must meet the rules: a quote that is not empty and within the limits, and consent given.

### 6. A form is not a signal. How did we connect them, and what did it give us?

`toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), { initialValue: … })`. The `values()` signal drives the live character counter, the `quoteLength` computed and the preview card. They update as the student types, without manual change detection. A separate `valueChanges` subscription sets `changed`, which drives the "Unsaved changes" status line.
