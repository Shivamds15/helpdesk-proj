<?php

namespace App\Enums;

enum TicketCategory: string
{
    case GeneralQuestion = 'general_question';
    case TechnicalQuestion = 'technical_question';
    case RefundRequest = 'refund_request';
}
