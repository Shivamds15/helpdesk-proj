# E2E tests (Playwright)

No specs yet — this directory just holds the config's `testDir` target.

Runs against `.env.e2e` (`DB_DATABASE=helpdesk_laravel_e2e`), a Postgres
database dedicated to Playwright runs — never the local dev database used by
`php artisan serve` / `bun run dev`.

## One-time setup

```bash
createdb helpdesk_laravel_e2e   # or: psql -U postgres -c 'CREATE DATABASE helpdesk_laravel_e2e'
php artisan key:generate --env=e2e
bunx playwright install chromium
```

## Running

```bash
bun run test:e2e
```

`playwright.config.ts`'s `webServer` handles the rest: resets and reseeds
`helpdesk_laravel_e2e` (schema only — via `AdminUserSeeder`, not the demo-data
seeder), builds frontend assets, and boots `php artisan serve --env=e2e` on
port 8010 before tests run.
