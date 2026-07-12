<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AdminUserSeeder extends Seeder
{
    public const AI_AGENT_EMAIL = 'ai-agent@system.local';

    /**
     * Seed the essential accounts an environment needs to function: the
     * system AI agent and the admin account. Safe to run on every deploy —
     * existing accounts are updated in place rather than duplicated.
     */
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => self::AI_AGENT_EMAIL],
            [
                'name' => 'AI Agent',
                'password' => Str::random(40),
                'role' => Role::Agent,
                'is_ai_agent' => true,
                'email_verified_at' => now(),
            ]
        );

        User::query()->updateOrCreate(
            ['email' => config('helpdesk.seed_admin_email')],
            [
                'name' => 'Admin',
                'password' => config('helpdesk.seed_admin_password'),
                'role' => Role::Admin,
                'is_ai_agent' => false,
                'email_verified_at' => now(),
            ]
        );
    }
}
