<?php

namespace App\Jobs;

use App\Enums\TicketCategory;
use App\Models\Ticket;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use OpenAI\Laravel\Facades\OpenAI;

class ClassifyTicket implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [30, 60, 120];

    public function __construct(public Ticket $ticket) {}

    public function handle(): void
    {
        $categories = implode(', ', array_map(fn (TicketCategory $case) => $case->value, TicketCategory::cases()));

        $response = OpenAI::chat()->create([
            'model' => 'llama-3.3-70b-versatile',
            'messages' => [
                [
                    'role' => 'system',
                    'content' => 'You are a support ticket classifier. '.
                        "Classify the ticket into exactly one of these categories: {$categories}. ".
                        'Return only the category value with no extra text.',
                ],
                [
                    'role' => 'user',
                    'content' => "Subject: {$this->ticket->subject}\n\nBody: {$this->ticket->body}",
                ],
            ],
        ]);

        $category = trim($response->choices[0]->message->content ?? '');
        $matched = TicketCategory::tryFrom($category);

        if ($matched === null) {
            Log::warning("Invalid category \"{$category}\" returned for ticket {$this->ticket->id}");

            return;
        }

        $this->ticket->update(['category' => $matched]);
    }
}
