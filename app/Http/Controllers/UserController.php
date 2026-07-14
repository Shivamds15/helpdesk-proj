<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'search' => ['sometimes', 'string'],
            'sort_by' => ['sometimes', 'in:name,email,role,created_at'],
            'sort_order' => ['sometimes', 'in:asc,desc'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $sortBy = $validated['sort_by'] ?? 'created_at';
        $sortOrder = $validated['sort_order'] ?? 'desc';

        $users = User::query()
            ->where('is_ai_agent', false)
            ->when($validated['search'] ?? null, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'ilike', "%{$search}%")
                        ->orWhere('email', 'ilike', "%{$search}%");
                });
            })
            ->orderBy($sortBy, $sortOrder)
            ->paginate(20, ['id', 'name', 'email', 'role', 'created_at'])
            ->withQueryString();

        return Inertia::render('users/index', [
            'users' => $users,
            'filters' => $validated,
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $user = User::create([
            ...$request->validated(),
            'role' => Role::Agent,
        ]);

        return back()->with('success', "{$user->name} was added as an agent.");
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);

        return back()->with('success', "{$user->name} was updated.");
    }

    public function destroy(User $user): RedirectResponse
    {
        abort_if($user->role === Role::Admin, 403, 'Admin users cannot be deleted');

        $name = $user->name;

        $user->assignedTickets()->update(['assigned_to_id' => null]);
        $user->delete();

        return back()->with('success', "{$name} was deleted.");
    }
}
