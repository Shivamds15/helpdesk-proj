<?php

namespace App\Enums;

enum TicketStatus: string
{
    case New = 'new';
    case Processing = 'processing';
    case Open = 'open';
    case Resolved = 'resolved';
    case Closed = 'closed';
}
