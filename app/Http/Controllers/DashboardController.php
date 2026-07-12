<?php

namespace App\Http\Controllers;

use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $aiAgentId = User::where('is_ai_agent', true)->value('id');

        $totalTickets = Ticket::whereIn('status', ['open', 'resolved', 'closed'])->count();
        $openTickets = Ticket::where('status', 'open')->count();
        $totalResolved = Ticket::where('status', 'resolved')->count();
        $resolvedByAi = Ticket::where('status', 'resolved')->where('assigned_to_id', $aiAgentId)->count();

        $resolvedTickets = Ticket::where('status', 'resolved')->get(['created_at', 'updated_at']);
        $avgResolutionSeconds = $resolvedTickets->isEmpty()
            ? 0
            : (int) $resolvedTickets->map(fn (Ticket $ticket) => $ticket->updated_at->diffInSeconds($ticket->created_at))->average();

        $thirtyDaysAgo = Carbon::now()->subDays(29)->startOfDay();

        $countsByDate = Ticket::where('created_at', '>=', $thirtyDaysAgo)
            ->selectRaw('DATE(created_at) as date, COUNT(*) as count')
            ->groupBy('date')
            ->pluck('count', 'date');

        $dailyVolume = collect(range(0, 29))->map(function (int $offset) use ($thirtyDaysAgo, $countsByDate) {
            $date = $thirtyDaysAgo->copy()->addDays($offset)->toDateString();

            return ['date' => $date, 'tickets' => (int) ($countsByDate[$date] ?? 0)];
        });

        return Inertia::render('dashboard', [
            'stats' => [
                'totalTickets' => $totalTickets,
                'openTickets' => $openTickets,
                'resolvedByAI' => $resolvedByAi,
                'aiResolutionRate' => $totalResolved > 0 ? round($resolvedByAi / $totalResolved * 100, 1) : 0,
                'avgResolutionTime' => $avgResolutionSeconds,
            ],
            'dailyVolume' => $dailyVolume,
        ]);
    }
}
