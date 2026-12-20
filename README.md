# GIU Yearbook - Assignment 1

Completed student card component for the GIU Yearbook Angular starter.

## Run locally

Use a Node.js version supported by Angular 22: Node 22.22.3+, 24.15.0+, or 26+.

```bash
npm ci
npm start
```

Open http://localhost:4200. The directory shows eight student cards with portraits, names, faculties, class years, quotes, and links to their student stories.

## Lab 7

- **Task 1** adds a student login form, a mock API that sets an HttpOnly session cookie, and a protected profile route. “Keep me signed in” sets a seven-day cookie.
- **Task 2** adds the student story editor with a live quote preview and a per-student draft. Save a draft and refresh the profile or open it in another tab to restore it.

Use the practice account from the Lab 7 handout to sign in. The mock server runs with `npm start`.

[Lab 7 answers](LAB-7-ANSWERS.md)

## Lab 8

Unit tests with Vitest and TestBed for `SavedService`, `authGuard`, `StudentService`, `StudentCard`, `StoryDraftService` and `ProfilePage`. Run `npx ng test --no-watch`, or add `--coverage` for a coverage report. [Lab 8 answers](LAB-8-ANSWERS.md)

## Assignment implementation

- `src/app/components/student-card/`: standalone `app-student-card` with a required `Student` signal input, accessible whole-card router link, lazy portrait loading, and signal/computed image fallback.
- Scoped CSS uses the starter's design tokens, 310:246 photo proportions, 20px body padding, 12px text gaps, Inter names, Lora quotes, red arrows, and a lift/shadow on hover. The global keyboard focus ring is preserved, and reduced-motion preferences are respected.
- The students page renders cards inside its existing responsive grid and retains search, faculty filtering, and sorting.
- Dynamic student URLs use server rendering so the required build succeeds without needing prerender parameters for every student ID.
- [Assignment answers and reflections](ASSIGNMENT-ANSWERS.md).

## Validation

```bash
npm test -- --watch=false
npx ng build --configuration development
npm run build
```

Ten automated tests cover card data, accessible labels, router navigation, image fallback and recovery, directory search/filter/sort, loading/error states, and the application shell.

Manual browser checks: eight loaded portraits and four columns at 1280px; one column with no horizontal overflow at 390px; search for `maya`; faculty filtering; alphabetical sorting; keyboard focus; student story navigation; missing-image fallback with the temporary JSON change reverted.

The original course project remains the source of the page layout and assets. Only the assignment component, its integration, supporting tests, build configuration fix, and documentation are changed.

## Lab 9

[Laravel API setup and Postman tests](backend/README.md) · [Lab 9 answers](LAB-9-ANSWERS.md)

## Lab 10

[Lab 10B and 10C answers](LAB-10-ANSWERS.md)
