import { defineConfig, devices } from '@playwright/test';

const PORT = 8010;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'html',

    use: {
        baseURL: BASE_URL,
        trace: 'on-first-retry',
    },

    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],

    // Runs against database/config in .env.e2e (DB_DATABASE=helpdesk_laravel_e2e),
    // never the local dev database. Resets and reseeds the schema on every run.
    webServer: {
        command:
            'php artisan migrate:fresh --env=e2e --seed --seeder=AdminUserSeeder --force && ' +
            'bun run build && ' +
            `php artisan serve --env=e2e --port=${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
