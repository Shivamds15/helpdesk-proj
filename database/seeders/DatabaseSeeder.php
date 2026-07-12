<?php

namespace Database\Seeders;

use App\Enums\TicketStatus;
use App\Models\Ticket;
use App\Models\TicketReply;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(AdminUserSeeder::class);

        if (app()->isProduction()) {
            $this->command?->warn('Skipping demo data seeding in production. Use `--class=AdminUserSeeder` instead.');

            return;
        }

        $aiAgent = User::where('email', AdminUserSeeder::AI_AGENT_EMAIL)->firstOrFail();

        $agent = User::factory()->create([
            'name' => 'Jane Agent',
            'email' => 'agent@example.com',
        ]);

        Ticket::factory(20)
            ->create()
            ->each(function (Ticket $ticket) use ($agent, $aiAgent) {
                if ($ticket->status === TicketStatus::Open) {
                    return;
                }

                $resolvedByAi = fake()->boolean(40);

                $ticket->update([
                    'assigned_to_id' => $resolvedByAi ? $aiAgent->id : $agent->id,
                ]);

                TicketReply::factory()->create([
                    'ticket_id' => $ticket->id,
                    'user_id' => $resolvedByAi ? null : $agent->id,
                ]);
            });
    }
}
