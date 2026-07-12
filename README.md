# Helpdesk (Laravel Edition)

An AI-powered support ticket management system, built on a modern Laravel stack.

## Tech Stack

- **Framework**: Laravel 12 (PHP 8.2)
- **Frontend**: Inertia.js + React + TypeScript + Tailwind + shadcn/ui
- **Database**: PostgreSQL
- **AI**: OpenAI (`openai-php/laravel`) for ticket classification and auto-resolution
- **Queue**: Laravel database queue driver
- **Testing**: Pest

## Features

- Email-in ticket creation via an inbound webhook (SendGrid-style payload), with reply threading
- AI classification of ticket category (general question / technical question / refund request)
- AI auto-resolution using a knowledge base, escalating to a human agent when it can't answer
- Ticket list with status/category filtering, search, and pagination
- Ticket detail view with reply thread, status/category/assignment controls
- Admin-only user management (create/edit/delete agents)
- Dashboard with ticket stats and a 30-day volume chart

## Setup

```bash
composer install
bun install

cp .env.example .env
php artisan key:generate
```

Configure `.env`:

- `DB_*` — PostgreSQL connection
- `OPENAI_API_KEY` — required for AI classification/auto-resolve
- `WEBHOOK_SECRET` — required for the inbound email webhook (SendGrid Inbound Parse; needs an owned domain)
- `IMAP_*` — required for the Gmail inbound polling command (`tickets:fetch-inbound-emails`), an
  alternative to the SendGrid webhook that doesn't require owning a domain. Use a Gmail App
  Password, not your normal password: https://myaccount.google.com/apppasswords
- `SENTRY_LARAVEL_DSN` / `VITE_SENTRY_DSN` — optional; error tracking for backend/frontend
  respectively. Leave blank to disable.
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — the seeded admin account

```bash
php artisan migrate --seed
```

## Development

```bash
php artisan serve       # backend, http://localhost:8000
bun run dev             # Vite dev server (HMR)
php artisan queue:work  # processes classify-ticket / auto-resolve-ticket jobs
```

## Testing

```bash
php artisan test
```

## Ticket Lifecycle

Inbound emails hit `POST /api/webhooks/inbound-email?secret=...` and are created with status
`new`, assigned to the system "AI Agent" user, and enqueue two jobs:

1. `ClassifyTicket` — assigns a category
2. `AutoResolveTicket` — moves the ticket to `processing`, attempts an AI-generated resolution
   from the knowledge base (`resources/knowledge-base.md`), then either resolves the ticket
   (stays assigned to AI Agent) or opens it for a human agent (`ESCALATE`)

Agents and admins manage tickets from `/tickets`; only admins can manage users at `/users`.

## Deployment (Railway)

The app ships with a multi-stage `Dockerfile` (Node build → Composer install → PHP runtime),
verified locally with `docker build` and a smoke-tested container run against Postgres. Railway
auto-detects and builds the `Dockerfile` with no extra config needed.

### 1. Provision Postgres

Add a Postgres plugin to the Railway project. It exposes `DATABASE_URL` automatically.

### 2. Create the web service

Deploy from this repo (GitHub integration or `railway up`). Set these environment variables:

- `APP_KEY` — generate locally with `php artisan key:generate --show` and paste the output
- `APP_ENV=production`, `APP_DEBUG=false`
- `APP_URL` — the Railway-assigned domain (or custom domain), `https://...`
- `DB_CONNECTION=pgsql`, `DB_URL=${{Postgres.DATABASE_URL}}` (Railway variable reference)
- `SESSION_DRIVER=database`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database`
- `MAIL_MAILER=smtp` + `MAIL_HOST`/`MAIL_PORT`/`MAIL_USERNAME`/`MAIL_PASSWORD`/`MAIL_ENCRYPTION`/
  `MAIL_FROM_ADDRESS` — **required**, otherwise ticket replies never reach customers (see above)
- `OPENAI_API_KEY`, `WEBHOOK_SECRET`, `IMAP_*`, `SENTRY_LARAVEL_DSN`, `VITE_SENTRY_DSN`,
  `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` as needed (see above)
- `SENTRY_ENVIRONMENT=production` (defaults to `local` in `.env.example` — override it)
- `LOG_CHANNEL=stderr` — **required**. The container filesystem is ephemeral (wiped on every
  restart/redeploy), so the default `stack`/`single` file channel silently loses all logs. `stderr`
  makes Railway's own log viewer capture everything instead.
- `SESSION_SECURE_COOKIE=true` — belt-and-suspenders on top of `trustProxies`; ensures the session
  cookie is never sent over plain HTTP.

The container's default start command (`docker/entrypoint.sh`) runs migrations, caches config/
routes/views, then serves on `$PORT` — Railway sets `$PORT` automatically, nothing to configure.

### 3. Add a queue worker service

Second Railway service, same repo/image, but override the **Start Command** in service settings to:

```
php artisan queue:work --tries=3
```

### 4. Add a scheduler service

Third Railway service, same repo/image, override the **Start Command** to:

```
php artisan schedule:work
```

This replaces cron — it keeps the process running and fires `tickets:fetch-inbound-emails` every
minute (see `routes/console.php`).

Run `php artisan migrate --seed` once (via `railway run`) after the first deploy if you need the
seeded admin account, or rely on `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` with your own seeder.
