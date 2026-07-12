<?php

namespace App\Jobs;

use App\Enums\SenderType;
use App\Enums\TicketStatus;
use App\Mail\TicketReplyMail;
use App\Models\Ticket;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use OpenAI\Laravel\Facades\OpenAI;
use Throwable;

class AutoResolveTicket implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [30, 60, 120];

    public function __construct(public Ticket $ticket) {}

    public function handle(): void
    {
        $this->ticket->update(['status' => TicketStatus::Processing]);

        $knowledgeBase = file_get_contents(config('helpdesk.knowledge_base_path'));
        $firstName = explode(' ', $this->ticket->sender_name)[0];

        try {
            $response = OpenAI::chat()->create([
                'model' => 'llama-3.3-70b-versatile',
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => 'You are a friendly and professional support agent. '.
                            "Use ONLY the following knowledge base to answer the customer's question.\n\n".
                            $knowledgeBase."\n\n".
                            "Guidelines for your response:\n".
                            "- Address the customer by their first name: {$firstName}\n".
                            "- Use a warm, professional, and customer-friendly tone\n".
                            "- Format the response clearly with line breaks between paragraphs\n".
                            "- Use bullet points or numbered lists when listing steps or multiple items\n".
                            "- End with an offer to help further, e.g. 'If you have any other questions, feel free to reach out.'\n".
                            "- Sign off with:\n\nBest regards,\nSupport Team\n\n".
                            'If the knowledge base does NOT contain enough information to fully resolve the question, '.
                            'respond with exactly "ESCALATE" and nothing else.',
                    ],
                    [
                        'role' => 'user',
                        'content' => "Subject: {$this->ticket->subject}\n\nBody: {$this->ticket->body}",
                    ],
                ],
            ]);

            $text = trim($response->choices[0]->message->content ?? '');
        } catch (Throwable $e) {
            Log::error("Auto-resolve AI call failed for ticket {$this->ticket->id}: {$e->getMessage()}");

            $this->ticket->update(['status' => TicketStatus::Open, 'assigned_to_id' => null]);

            return;
        }

        if ($text === 'ESCALATE') {
            $this->ticket->update(['status' => TicketStatus::Open, 'assigned_to_id' => null]);

            return;
        }

        $this->ticket->replies()->create([
            'body' => $text,
            'sender_type' => SenderType::Agent,
            'user_id' => null,
        ]);

        $this->ticket->update(['status' => TicketStatus::Resolved]);

        Mail::to($this->ticket->sender_email)->queue(new TicketReplyMail($this->ticket, $text));
    }
}
