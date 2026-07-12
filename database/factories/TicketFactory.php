<?php

namespace Database\Factories;

use App\Enums\TicketCategory;
use App\Enums\TicketStatus;
use App\Models\Ticket;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Ticket>
 */
class TicketFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'subject' => fake()->sentence(6),
            'body' => fake()->paragraphs(3, true),
            'body_html' => null,
            'status' => fake()->randomElement([TicketStatus::Open, TicketStatus::Resolved, TicketStatus::Closed]),
            'category' => fake()->randomElement(TicketCategory::cases()),
            'sender_name' => fake()->name(),
            'sender_email' => fake()->safeEmail(),
            'assigned_to_id' => null,
        ];
    }
}
