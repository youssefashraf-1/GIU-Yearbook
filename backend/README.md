# GIU Yearbook Lab 9

Requires PHP 8.2+ with the Laravel extensions and pdo_mysql, Composer 2, MySQL, and Postman. Angular keeps its existing data source until Lab 9B.

1. Create a local MySQL database named `giu_yearbook` with collation `utf8mb4_unicode_ci`.
2. From `backend/`, run `cp .env.example .env`. Enter your local database credentials and your assigned Cloudinary credentials in `.env`. Keep the secret on the server.
3. Run `composer install`, `php artisan key:generate`, `php artisan migrate`, and `php artisan serve`.
4. Import `postman/giu-yearbook.postman_collection.json` into Postman Desktop. Set the working directory to `backend/postman` so the two upload requests can read their fixtures.
5. Run the full collection against a fresh lab database. The setup folder creates the eight assigned students through HTTP. The checks use a separate temporary student and delete it last. For repeat runs, select only the **API checks** folder to keep the seed data unchanged.

With Newman installed, run `newman run giu-yearbook.postman_collection.json` from `backend/postman`. To rerun only the checks add `--folder "API checks"`. Valid upload needs active Cloudinary credentials. Run `php artisan test` from `backend/` with pdo_sqlite enabled for isolated photo lifecycle tests with a simulated image service.

## Expected experiment results

- Each successful POST creates a new row, including identical requests. Two POSTs increase the total by two.
- Replacing a student twice with the same PUT leaves the same public fields. Repeated GETs leave the row unchanged. DELETE leaves the row absent, even when a second attempt gets 404.
- A missing student returns 404. An unknown faculty, a nonnumeric year or a PUT missing its quote returns 422. A PATCH containing only a valid quote returns 200 and preserves other fields.
- Without an Accept header requesting JSON, Laravel may redirect an invalid form request and show HTML. Restore the collection header after trying this manually.
