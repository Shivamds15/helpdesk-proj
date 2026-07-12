<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('users/index', [
            'users' => User::where('is_ai_agent', false)
                ->orderBy('created_at')
                ->get(['id', 'name', 'email', 'role', 'created_at']),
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
