<?php

namespace App\Console\Commands;

use App\Services\InboundEmailTicketIntake;
use Illuminate\Console\Command;
use Webklex\PHPIMAP\ClientManager;
use Webklex\PHPIMAP\Message;

class FetchInboundEmails extends Command
{
    protected $signature = 'tickets:fetch-inbound-emails';

    protected $description = 'Poll the configured IMAP inbox for new client emails and create/update tickets from them';

    public function handle(ClientManager $clientManager, InboundEmailTicketIntake $intake): int
    {
        $client = $clientManager->account();
        $client->connect();

        $messages = $client->getFolder('INBOX')->messages()->unseen()->get();

        foreach ($messages as $message) {
            /** @var Message $message */
            $from = $message->from->first();

            if (! $from) {
                $message->setFlag('Seen');

                continue;
            }

            $ticket = $intake->handle(
                $from->full !== '' ? $from->full : $from->mail,
                $message->subject->toString() ?: null,
                $message->getTextBody() ?: null,
                $message->getHTMLBody() ?: null,
            );

            $message->setFlag('Seen');

            $this->info("Ticket #{$ticket->id} ".($ticket->wasRecentlyCreated ? 'created' : 'updated')." from {$from->mail}");
        }

        $this->info("Processed {$messages->count()} message(s).");

        return self::SUCCESS;
    }
}
