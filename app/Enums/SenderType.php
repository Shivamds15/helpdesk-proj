<?php

namespace App\Enums;

enum SenderType: string
{
    case Agent = 'agent';
    case Customer = 'customer';
}
