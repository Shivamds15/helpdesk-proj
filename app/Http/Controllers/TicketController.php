<?php

namespace App\Http\Controllers;

use App\Enums\SenderType;
use App\Enums\TicketStatus;
use App\Http\Requests\PolishReplyRequest;
use App\Http\Requests\StoreTicketReplyRequest;
use App\Http\Requests\UpdateTicketRequest;
use App\Mail\TicketReplyMail;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;
use OpenAI\Laravel\Facades\OpenAI;

class TicketController extends Controller
{
    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'string'],
            'category' => ['sometimes', 'string'],
            'search' => ['sometimes', 'string'],
            'sort_by' => ['sometimes', 'in:created_at,subject,status,category,sender_name'],
            'sort_order' => ['sometimes', 'in:asc,desc'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $sortBy = $validated['sort_by'] ?? 'created_at';
        $sortOrder = $validated['sort_order'] ?? 'desc';

        $tickets = Ticket::query()
            ->when(
                $validated['status'] ?? null,
                fn ($query, $status) => $query->where('status', $status),
                fn ($query) => $query->whereIn('status', ['open', 'resolved', 'closed'])
            )
            ->when($validated['category'] ?? null, fn ($query, $category) => $query->where('category', $category))
            ->when($validated['search'] ?? null, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('subject', 'ilike', "%{$search}%")
                        ->orWhere('sender_name', 'ilike', "%{$search}%")
                        ->orWhere('sender_email', 'ilike', "%{$search}%");
                });
            })
            ->orderBy($sortBy, $sortOrder)
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('tickets/index', [
            'tickets' => $tickets,
            'filters' => $validated,
        ]);
    }

    public function show(Ticket $ticket): Response
    {
        $ticket->load(['assignedTo:id,name', 'replies.user:id,name']);

        return Inertia::render('tickets/show', [
            'ticket' => $ticket,
            'agents' => User::query()
                ->where('is_ai_agent', false)
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    public function update(UpdateTicketRequest $request, Ticket $ticket): RedirectResponse
    {
        $ticket->update($request->validated());

        return back()->with('success', 'Ticket updated.');
    }

    public function storeReply(StoreTicketReplyRequest $request, Ticket $ticket): RedirectResponse
    {
        $body = $request->validated('body');

        $ticket->replies()->create([
            'body' => $body,
            'sender_type' => SenderType::Agent,
            'user_id' => $request->user()->id,
        ]);

        if ($ticket->status !== TicketStatus::Resolved) {
            $ticket->update(['status' => TicketStatus::Resolved]);
        }

        Mail::to($ticket->sender_email)->queue(new TicketReplyMail($ticket, $body));

        return back()->with('success', 'Reply sent.');
    }

    public function summarize(Ticket $ticket): JsonResponse
    {
        $ticket->load('replies.user:id,name');

        $conversation = $ticket->replies->map(function ($reply) use ($ticket) {
            $sender = $reply->sender_type === SenderType::Agent
                ? ($reply->user?->name ?? 'Agent')
                : $ticket->sender_name;

            return "{$sender}: {$reply->body}";
        })->implode("\n\n");

        try {
            $response = OpenAI::chat()->create([
                'model' => 'llama-3.3-70b-versatile',
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => 'You are a helpful assistant that summarizes support ticket conversations. '.
                            "Provide a clear, concise summary that captures the customer's issue, any actions taken, and the current status. ".
                            'Keep the summary to 2-4 sentences. Return only the summary with no preamble.',
                    ],
                    [
                        'role' => 'user',
                        'content' => "Subject: {$ticket->subject}\n\n".
                            "Customer message:\n{$ticket->body}\n\n".
                            ($conversation !== '' ? "Conversation:\n{$conversation}" : 'No replies yet.'),
                    ],
                ],
            ]);
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['message' => 'AI summary is temporarily unavailable. Please try again.'], 503);
        }

        return response()->json(['summary' => trim($response->choices[0]->message->content ?? '')]);
    }

    public function polish(PolishReplyRequest $request, Ticket $ticket): JsonResponse
    {
        $agentName = $request->user()->name;
        $customerName = explode(' ', $ticket->sender_name)[0];

        try {
            $response = OpenAI::chat()->create([
                'model' => 'llama-3.3-70b-versatile',
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => 'You are a helpful writing assistant for a customer support team. '.
                            'Improve the given reply for clarity, professional tone, and grammar. '.
                            'Preserve the original meaning and keep the response concise. '.
                            'Return only the improved text with no preamble or explanation. '.
                            "Address the customer by their name: {$customerName}. ".
                            "End the reply with a sign-off using the agent's name: {$agentName}.",
                    ],
                    [
                        'role' => 'user',
                        'content' => $request->validated('body'),
                    ],
                ],
            ]);
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['message' => 'AI polish is temporarily unavailable. Please try again.'], 503);
        }

        return response()->json(['body' => trim($response->choices[0]->message->content ?? '')]);
    }
}
