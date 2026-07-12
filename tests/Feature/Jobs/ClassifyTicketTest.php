<?php

use App\Enums\TicketCategory;
use App\Jobs\ClassifyTicket;
use App\Models\Ticket;
use OpenAI\Laravel\Facades\OpenAI;
use OpenAI\Responses\Chat\CreateResponse;

test('it classifies a ticket using the AI response', function () {
    OpenAI::fake([
        CreateResponse::fake([
            'choices' => [
                ['message' => ['role' => 'assistant', 'content' => 'refund_request']],
            ],
        ]),
    ]);

    $ticket = Ticket::factory()->create(['category' => null]);

    (new ClassifyTicket($ticket))->handle();

    expect($ticket->fresh()->category)->toBe(TicketCategory::RefundRequest);
});

test('it ignores an invalid category returned by the AI', function () {
    OpenAI::fake([
        CreateResponse::fake([
            'choices' => [
                ['message' => ['role' => 'assistant', 'content' => 'not_a_real_category']],
            ],
        ]),
    ]);

    $ticket = Ticket::factory()->create(['category' => null]);

    (new ClassifyTicket($ticket))->handle();

    expect($ticket->fresh()->category)->toBeNull();
});
