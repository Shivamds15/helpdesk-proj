<?php

use App\Enums\SenderType;
use App\Enums\TicketCategory;
use App\Enums\TicketStatus;
use App\Mail\TicketReplyMail;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use OpenAI\Laravel\Facades\OpenAI;
use OpenAI\Responses\Chat\CreateResponse;

test('guests are redirected to login', function () {
    $this->get('/tickets')->assertRedirect('/login');
});

test('agents can view the ticket list', function () {
    $agent = User::factory()->create();
    Ticket::factory(3)->create(['status' => TicketStatus::Open]);
    Ticket::factory()->create(['status' => TicketStatus::New]);

    $response = $this->actingAs($agent)->get('/tickets');

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page->component('tickets/index')
        ->has('tickets.data', 3)
    );
});

test('new and processing tickets are excluded from the default list', function () {
    $agent = User::factory()->create();
    Ticket::factory()->create(['status' => TicketStatus::New]);
    Ticket::factory()->create(['status' => TicketStatus::Processing]);
    Ticket::factory()->create(['status' => TicketStatus::Open]);

    $response = $this->actingAs($agent)->get('/tickets');

    $response->assertInertia(fn ($page) => $page->has('tickets.data', 1));
});

test('agents can filter tickets by status', function () {
    $agent = User::factory()->create();
    Ticket::factory()->create(['status' => TicketStatus::Open]);
    Ticket::factory()->create(['status' => TicketStatus::Closed]);

    $response = $this->actingAs($agent)->get('/tickets?status=closed');

    $response->assertInertia(fn ($page) => $page->has('tickets.data', 1));
});

test('agents can view a ticket and its replies', function () {
    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create();

    $response = $this->actingAs($agent)->get("/tickets/{$ticket->id}");

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page->component('tickets/show')
        ->where('ticket.id', $ticket->id)
    );
});

test('agents can update ticket status, category and assignment', function () {
    $agent = User::factory()->create();
    $otherAgent = User::factory()->create();
    $ticket = Ticket::factory()->create(['status' => TicketStatus::Open]);

    $response = $this->actingAs($agent)->patch("/tickets/{$ticket->id}", [
        'status' => 'closed',
        'category' => 'refund_request',
        'assigned_to_id' => $otherAgent->id,
    ]);

    $response->assertRedirect();
    expect($ticket->fresh())
        ->status->toBe(TicketStatus::Closed)
        ->category->toBe(TicketCategory::RefundRequest)
        ->assigned_to_id->toBe($otherAgent->id);
});

test('replying to a ticket marks it resolved and emails the customer', function () {
    Mail::fake();
    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create(['status' => TicketStatus::Open]);

    $response = $this->actingAs($agent)->post("/tickets/{$ticket->id}/replies", [
        'body' => 'Thanks for reaching out, this is resolved.',
    ]);

    $response->assertRedirect();
    expect($ticket->fresh()->status)->toBe(TicketStatus::Resolved);
    expect($ticket->replies)->toHaveCount(1);
    expect($ticket->replies->first())
        ->sender_type->toBe(SenderType::Agent)
        ->user_id->toBe($agent->id);

    Mail::assertQueued(TicketReplyMail::class, fn (TicketReplyMail $mail) => $mail->hasTo($ticket->sender_email));
});

test('reply body is required', function () {
    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create();

    $response = $this->actingAs($agent)->post("/tickets/{$ticket->id}/replies", ['body' => '']);

    $response->assertSessionHasErrors('body');
});

test('agents can request an AI summary of the ticket', function () {
    OpenAI::fake([
        CreateResponse::fake([
            'choices' => [
                ['message' => ['role' => 'assistant', 'content' => 'Customer needs a refund; still unresolved.']],
            ],
        ]),
    ]);

    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create();

    $response = $this->actingAs($agent)->postJson("/tickets/{$ticket->id}/summarize");

    $response->assertOk();
    $response->assertJson(['summary' => 'Customer needs a refund; still unresolved.']);
});

test('agents can polish a draft reply', function () {
    OpenAI::fake([
        CreateResponse::fake([
            'choices' => [
                ['message' => ['role' => 'assistant', 'content' => 'Here is a more polished reply.']],
            ],
        ]),
    ]);

    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create();

    $response = $this->actingAs($agent)->postJson("/tickets/{$ticket->id}/polish", [
        'body' => 'hey heres the answer',
    ]);

    $response->assertOk();
    $response->assertJson(['body' => 'Here is a more polished reply.']);
});

test('polishing requires a body', function () {
    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create();

    $response = $this->actingAs($agent)->postJson("/tickets/{$ticket->id}/polish", ['body' => '']);

    $response->assertUnprocessable();
    $response->assertJsonValidationErrors('body');
});
