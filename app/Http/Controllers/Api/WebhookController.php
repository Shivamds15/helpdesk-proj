<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\InboundEmailTicketIntake;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebhookController extends Controller
{
    public function inboundEmail(Request $request, InboundEmailTicketIntake $intake): JsonResponse
    {
        $validated = $request->validate([
            'from' => ['required', 'string'],
            'subject' => ['nullable', 'string'],
            'text' => ['nullable', 'string'],
            'html' => ['nullable', 'string'],
        ]);

        $ticket = $intake->handle(
            $validated['from'],
            $validated['subject'] ?? null,
            $validated['text'] ?? null,
            $validated['html'] ?? null,
        );

        return response()->json(['ticket' => $ticket], $ticket->wasRecentlyCreated ? 201 : 200);
    }
}
