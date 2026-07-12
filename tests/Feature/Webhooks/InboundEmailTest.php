<?php

use App\Enums\SenderType;
use App\Enums\TicketStatus;
use App\Jobs\AutoResolveTicket;
use App\Jobs\ClassifyTicket;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    config(['helpdesk.webhook_secret' => 'test-secret']);
});

test('the endpoint requires a valid webhook secret', function () {
    $this->postJson('/api/webhooks/inbound-email', [
        'from' => 'Jane Doe <jane@example.com>',
        'subject' => 'Help needed',
        'text' => 'Please help.',
    ])->assertUnauthorized();
});

test('an inbound email creates a new ticket and enqueues AI jobs', function () {
    Queue::fake();
    User::factory()->create(['is_ai_agent' => true]);

    $response = $this->postJson('/api/webhooks/inbound-email?secret=test-secret', [
        'from' => 'Jane Doe <jane@example.com>',
        'subject' => 'Re: Help needed',
        'text' => 'Please help me with my account.',
    ]);

    $response->assertCreated();

    $ticket = Ticket::first();
    expect($ticket)
        ->subject->toBe('Help needed')
        ->sender_name->toBe('Jane Doe')
        ->sender_email->toBe('jane@example.com')
        ->status->toBe(TicketStatus::New);

    Queue::assertPushed(ClassifyTicket::class);
    Queue::assertPushed(AutoResolveTicket::class);
});

test('a reply from the same sender on an open ticket is threaded instead of creating a new ticket', function () {
    Queue::fake();
    $ticket = Ticket::factory()->create([
        'subject' => 'Help needed',
        'sender_email' => 'jane@example.com',
        'status' => TicketStatus::Open,
    ]);

    $response = $this->postJson('/api/webhooks/inbound-email?secret=test-secret', [
        'from' => 'Jane Doe <jane@example.com>',
        'subject' => 'Re: Help needed',
        'text' => 'Following up on this.',
    ]);

    $response->assertOk();
    expect(Ticket::count())->toBe(1);
    expect($ticket->fresh()->replies)->toHaveCount(1);
    expect($ticket->fresh()->replies->first()->sender_type)->toBe(SenderType::Customer);
    Queue::assertNotPushed(ClassifyTicket::class);
});

test('a reply from the same sender on a resolved ticket creates a new ticket', function () {
    Queue::fake();
    User::factory()->create(['is_ai_agent' => true]);
    Ticket::factory()->create([
        'subject' => 'Help needed',
        'sender_email' => 'jane@example.com',
        'status' => TicketStatus::Resolved,
    ]);

    $response = $this->postJson('/api/webhooks/inbound-email?secret=test-secret', [
        'from' => 'Jane Doe <jane@example.com>',
        'subject' => 'Help needed',
        'text' => 'New issue entirely.',
    ]);

    $response->assertCreated();
    expect(Ticket::count())->toBe(2);
});
