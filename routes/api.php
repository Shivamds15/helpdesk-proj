<?php

use App\Http\Controllers\Api\WebhookController;
use Illuminate\Support\Facades\Route;

Route::post('webhooks/inbound-email', [WebhookController::class, 'inboundEmail'])
    ->middleware(array_filter(['webhook.secret', app()->isProduction() ? 'throttle:webhook' : null]))
    ->name('webhooks.inbound-email');
