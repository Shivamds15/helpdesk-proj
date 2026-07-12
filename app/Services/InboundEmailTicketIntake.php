<?php

namespace App\Services;

use App\Enums\SenderType;
use App\Enums\TicketStatus;
use App\Jobs\AutoResolveTicket;
use App\Jobs\ClassifyTicket;
use App\Models\Ticket;
use App\Models\User;

class InboundEmailTicketIntake
{
    public function handle(string $from, ?string $subject, ?string $text, ?string $html): Ticket
    {
        ['email' => $senderEmail, 'name' => $senderName] = $this->parseFromField($from);
        $subject = $this->stripSubjectPrefixes($subject ?? '(no subject)');
        $body = $text ?? '';

        $existingTicket = Ticket::where('sender_email', $senderEmail)
            ->whereNotIn('status', [TicketStatus::Resolved, TicketStatus::Closed])
            ->whereRaw('LOWER(subject) = ?', [mb_strtolower($subject)])
            ->first();

        if ($existingTicket) {
            $existingTicket->replies()->create([
                'body' => $body,
                'body_html' => $html,
                'sender_type' => SenderType::Customer,
                'user_id' => null,
            ]);

            return $existingTicket;
        }

        $ticket = Ticket::create([
            'subject' => $subject,
            'body' => $body,
            'body_html' => $html,
            'sender_name' => $senderName,
            'sender_email' => $senderEmail,
            'assigned_to_id' => User::where('is_ai_agent', true)->value('id'),
        ]);

        ClassifyTicket::dispatch($ticket);
        AutoResolveTicket::dispatch($ticket);

        return $ticket;
    }

    private function stripSubjectPrefixes(string $subject): string
    {
        return trim(preg_replace('/^(Re:\s*|Fwd:\s*)+/i', '', $subject));
    }

    /**
     * @return array{email: string, name: string}
     */
    private function parseFromField(string $from): array
    {
        if (preg_match('/^(.*?)\s*<(.+)>$/', $from, $matches)) {
            $name = trim($matches[1]);

            return ['name' => $name !== '' ? $name : $matches[2], 'email' => $matches[2]];
        }

        return ['name' => $from, 'email' => $from];
    }
}
