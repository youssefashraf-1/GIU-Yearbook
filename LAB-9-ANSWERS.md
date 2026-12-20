# Lab 9: A REST API with Laravel, MySQL and Postman — Answers

Setup and run instructions are in [backend/README.md](backend/README.md). The Postman collection is `backend/postman/giu-yearbook.postman_collection.json`.

## Experiment A: safe and idempotent

| Send this | Prediction | What we see |
| --- | --- | --- |
| POST the same body twice | `meta.total` grows by 2 | Two new rows with different ids. `meta.total` grows by 2. POST is not idempotent. |
| PUT the same body twice | Same answer | The second answer has the same fields as the first. The row ends in the same state. PUT is idempotent. |
| GET the same student three times | Nothing changes | Identical answers, and the row is untouched. GET is safe. |

## Experiment B: break it on purpose

| Request | Status | Why |
| --- | --- | --- |
| `GET /students/99999` | 404 | Route model binding finds no row |
| POST with `"faculty": "Medicine"` | 422 | `Rule::in(Student::FACULTIES)` |
| POST with `"classYear": "abc"` | 422 | `integer` rule |
| PUT without `quote` | 422 | PUT makes every field `required` |
| PATCH with only `{ "quote": "New" }` | 200 | PATCH fields are `sometimes`. Only the quote changes. |
| Request 6 without the `Accept: application/json` header | 302 redirect, then an HTML page | Laravel treats it as a browser form and redirects back with the errors |

## Reflection questions

### 1. Verbs: which are safe, which are idempotent? Why is DELETE idempotent although its second answer is 404?

| Verb | Meaning | Safe | Idempotent |
| --- | --- | --- | --- |
| POST | Create | no | no |
| GET | Read | yes | yes |
| PUT | Replace | no | yes |
| PATCH | Change some fields | no | depends on the change |
| DELETE | Delete | no | yes |

Setting `featured: true` is idempotent, while "add 1" would not be. Idempotence is about the **state of the server**, not the response. After the first DELETE the student is gone. After the second it is still gone, so the state is the same. Only the answer differs (204, then 404).

### 2. Why 422 and not 500? Who is at fault?

422 means "I understood your request, but the data breaks the rules". That is the client's mistake, and the `errors` object tells it what to fix. 500 means the server crashed: our bug. A bad request must never cause it, which is why `validate()` stops the request before any database code runs. 502 is a third case: our server is fine, but Cloudinary failed.

### 3. Why check `sort` against a list, and why add `orderBy('id')` after `orderBy('name')`?

**The whitelist.** `sort` comes from the URL, so a visitor controls it. Passing it straight into `orderBy()` would let them sort by any column, even a hidden one like `photo_public_id` or a password column, and learn its values from the order. Values that are not plain column names can also cause errors. `Rule::in(['featured', 'name'])` allows only what we mean and answers 422 otherwise.

**The tie-breaker.** Two rows with the same name, or the same `featured` value, have no defined order in SQL. The database may return them in a different order for page 1 and page 2, so a student appears twice and another never. `orderBy('id')` makes the order total and stable.

### 4. Why filter and paginate on the server? What would 8,000 students do to the old page?

The old page downloaded the whole JSON file and filtered it in the browser.

With 8,000 students, every visit would:

- download megabytes, including photo URLs and quotes
- parse and filter them on the phone's CPU
- keep them all in memory, just to show 6 cards

With `?search=&faculty=&page=&per_page=`, the database does the filtering with indexes and returns one page plus `meta.total`. The payload stays small no matter how big the table grows.

### 5. Why is a Postman test an integration test? What do Lab 8's unit tests check that it does not?

A Postman request runs through everything for real: the HTTP server, routing, validation, the controller, Eloquent, MySQL, the resource that shapes the JSON and, for uploads, Cloudinary. It checks that the pieces work together.

Lab 8's unit tests run one piece alone with everything else faked. Because of that, they can check things Postman cannot reach:

- Angular code at all, such as components, the guard and services
- exact edge cases such as damaged JSON or a full storage
- what the user sees in the DOM
- each case in milliseconds, without a server or a database

A failing unit test also points at the exact unit that broke.

### 6. Why upload at the backend? Why is the old image deleted last?

**Backend upload.**

- The Cloudinary API secret stays in `backend/.env` and never reaches the browser. The signature is a SHA-1 hash, so the secret is never sent.
- Laravel can reject bad files before uploading (`image`, `mimes`, `max:2048`).
- The URL and `public_id` are saved in the same request.

Uploading from the browser would need a public unsigned preset, which anyone could abuse, or a signing endpoint on the server anyway.

**Old image last.** The order is upload, save the new URL, then delete the old image. If the upload fails, the student keeps the old photo (and gets a 502). If saving fails, the old photo is still in the database and still exists. Deleting first could leave a student pointing to an image that no longer exists. The worst case with this order is an orphan image on Cloudinary, which costs a little storage but breaks nothing for the user.

## Note on seeding

`backend/database/seeders/DatabaseSeeder.php` (added in Lab 10C) creates the practice account and its linked student. A seeder writes straight to the database through Eloquent: it is fast and repeatable, and it skips the HTTP layer. POSTing by hand (the collection's seed folder) goes through validation, the controller and the JSON shape, so it doubles as a test of the API.
