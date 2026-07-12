<?php

use App\Enums\TicketStatus;
use App\Jobs\AutoResolveTicket;
use App\Mail\TicketReplyMail;
use App\Models\Ticket;
use Illuminate\Support\Facades\Mail;
use OpenAI\Laravel\Facades\OpenAI;
use OpenAI\Responses\Chat\CreateResponse;

test('it resolves a ticket, replies, and emails the customer when the AI can answer', function () {
    Mail::fake();
    OpenAI::fake([
        CreateResponse::fake([
            'choices' => [
                ['message' => ['role' => 'assistant', 'content' => 'Here is your answer. Best regards, Support Team']],
            ],
        ]),
    ]);

    $ticket = Ticket::factory()->create(['status' => TicketStatus::New, 'sender_name' => 'Jane Doe']);

    (new AutoResolveTicket($ticket))->handle();

    $ticket->refresh();
    expect($ticket->status)->toBe(TicketStatus::Resolved);
    expect($ticket->replies)->toHaveCount(1);
    expect($ticket->replies->first()->user_id)->toBeNull();

    Mail::assertQueued(TicketReplyMail::class, fn (TicketReplyMail $mail) => $mail->hasTo($ticket->sender_email));
});

test('it escalates to a human when the AI cannot answer, without emailing the customer', function () {
    Mail::fake();
    OpenAI::fake([
        CreateResponse::fake([
            'choices' => [
                ['message' => ['role' => 'assistant', 'content' => 'ESCALATE']],
            ],
        ]),
    ]);

    $ticket = Ticket::factory()->create(['status' => TicketStatus::New, 'assigned_to_id' => null]);

    (new AutoResolveTicket($ticket))->handle();

    $ticket->refresh();
    expect($ticket->status)->toBe(TicketStatus::Open);
    expect($ticket->replies)->toHaveCount(0);

    Mail::assertNothingQueued();
});
