# Lab 8: Unit Testing Angular Code — Answers

## What is in the repository

| Pattern | Spec file | Tests |
| --- | --- | --- |
| 1. Plain class | `src/app/services/saved.service.spec.ts` | 4 |
| 2. Fake dependency | `src/app/guards/auth.guard.spec.ts` | 3 |
| 3. Fake HTTP | `src/app/services/student.service.spec.ts`, `src/app/services/auth.service.spec.ts` | Lab 10 versions |
| 4. Component DOM | `src/app/components/student-card/student-card.spec.ts` | 4 |
| 5. Fake browser storage | `src/app/services/story-draft.service.spec.ts` | 3 |
| 6. Multi-fake page | `src/app/pages/profile-page/profile-page.spec.ts` | 5 |

- **Step 3:** After Lab 10B, `StudentService` talks to Laravel. It no longer reads `mock-api/students.json` behind `delay(400)`, so its spec now checks the `HttpParams` it sends and how it maps `{ data, meta }`. It still uses `HttpTestingController`, `expectOne`, `flush` and `verify()`.
- **Step 6:** The ProfilePage spec keeps the lab's four tests, adapted to `getStudent(id)`, and adds one test that the page asks for exactly the signed-in student.
- **The stray `patchValue` bug:** fixed in `ngOnInit`, which now runs `this.form.patchValue(draft?.values ?? { quote: student.quote })`, so a restored draft is never overwritten.
- **Step 7:** `@vitest/coverage-v8@5.0.3` matches `vitest 5.0.3`. Results:
  - `ng test --no-watch`: 11 files, 57 tests (including the Lab 7 take-home tests), all passing.
  - `ng test --no-watch --coverage`: about 88 % of statements covered.

## Questions from the lab

### Question 1: Three kinds of error in the generated specs. What did each test forget to give the component?

`ng generate component` writes a spec that only does `TestBed.configureTestingModule({ imports: [Component] })` and `expect(component).toBeTruthy()`. The real components need more:

1. **A required input.** Components such as `StudentCard` have `input.required<Student>()`. Nothing calls `setInput`, so rendering fails with *NG0950: Input is required but no value is available yet*.
2. **Providers for their services.** Components that inject `HttpClient` (through `StudentService` or `AuthService`) fail with *NullInjectorError: No provider for HttpClient*. The test gave neither `provideHttpClient()` nor a fake service.
3. **The router.** Components that use `routerLink`, `Router` or `ActivatedRoute` fail with *No provider for ActivatedRoute* / Router. The test forgot `provideRouter([])`.

### Question 2: One `SavedService` for the whole file instead of `beforeEach`. Which tests fail, and why?

When the tests run in file order, only the 4th fails:

- Test 1 starts from an empty service.
- Test 2 toggles 3 on and off, leaving the list empty again.
- Test 3 toggles 1, 2, 1 and leaves `[2]` behind.
- Test 4 reads `before = service.ids()`, which is now `[2]`, not `[]`, so `expect(before).toEqual([])` fails.

The tests now depend on what earlier tests left behind. Change the order, run one test alone, or add a test that leaves something saved, and different tests fail. Each test must start from a fresh instance.

### Question 3: Why flush a fake list of two students instead of reading the real file?

- A unit test must not depend on the network, a running server, or data that changes. If someone edits `students.json`, the test would break although the service is still correct.
- Two hand-written students make the expected result obvious (`toEqual(fakeStudents)`).
- The test runs in milliseconds and also lets us play a failing server (`flush('Boom', { status: 500 })`), which a real file cannot do.

We test the service's behaviour (right URL, right method, passes the answer or the error on), not the contents of a data file.

### Question 4: Why did clicking not show the stray-`patchValue` bug, and how did a three-fake test find it in milliseconds?

To see the bug by hand you need a saved draft whose quote differs from the directory quote, a reload, and a careful look at the quote field. Usually the draft quote was still the directory quote, or nobody checked that one field, so the bug stayed hidden.

The spec sets the exact situation in one line: `drafts.load.mockReturnValue({ … quote: 'My draft quote' … })`. It fakes the signed-in user and the student too, renders, and asserts the value of `#quote`. There is no server, no login and no clicking. The fakes make the rare case the default, and the assertion checks the one thing a human eye skips.
