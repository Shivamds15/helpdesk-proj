<?php

namespace Database\Factories;

use App\Enums\SenderType;
use App\Models\Ticket;
use App\Models\TicketReply;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TicketReply>
 */
class TicketReplyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'body' => fake()->paragraph(),
            'body_html' => null,
            'sender_type' => SenderType::Agent,
            'ticket_id' => Ticket::factory(),
            'user_id' => null,
        ];
    }
}
