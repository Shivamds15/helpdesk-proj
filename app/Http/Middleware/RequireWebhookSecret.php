<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireWebhookSecret
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = $request->query('secret') ?? $request->header('X-Webhook-Secret');

        abort_unless(
            filled(config('helpdesk.webhook_secret')) && hash_equals(config('helpdesk.webhook_secret'), (string) $secret),
            401
        );

        return $next($request);
    }
}
