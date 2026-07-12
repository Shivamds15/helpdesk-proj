<?php

return [
    'seed_admin_email' => env('SEED_ADMIN_EMAIL', 'admin@example.com'),
    'seed_admin_password' => env('SEED_ADMIN_PASSWORD', 'password'),
    'webhook_secret' => env('WEBHOOK_SECRET'),
    'knowledge_base_path' => resource_path('knowledge-base.md'),
];
