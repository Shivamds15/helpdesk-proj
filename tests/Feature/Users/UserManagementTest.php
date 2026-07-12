<?php

use App\Enums\Role;
use App\Models\Ticket;
use App\Models\User;

test('guests are redirected to login', function () {
    $this->get('/users')->assertRedirect('/login');
});

test('agents cannot access user management', function () {
    $agent = User::factory()->create();

    $this->actingAs($agent)->get('/users')->assertForbidden();
});

test('admins can view the user list', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->create();
    User::factory()->create(['is_ai_agent' => true]);

    $response = $this->actingAs($admin)->get('/users');

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page->component('users/index')
        ->has('users', 2)
    );
});

test('admins can create a new agent', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->post('/users', [
        'name' => 'New Agent',
        'email' => 'new-agent@example.com',
        'password' => 'password123',
    ]);

    $response->assertRedirect();
    $user = User::where('email', 'new-agent@example.com')->firstOrFail();
    expect($user->role)->toBe(Role::Agent);
});

test('creating a user rejects malformed email addresses', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->post('/users', [
        'name' => 'Bad Email',
        'email' => 'not an email',
        'password' => 'password123',
    ]);

    $response->assertSessionHasErrors('email');
    expect(User::where('name', 'Bad Email')->exists())->toBeFalse();
});

test('creating a user requires a unique email', function () {
    $admin = User::factory()->admin()->create();
    $existing = User::factory()->create();

    $response = $this->actingAs($admin)->post('/users', [
        'name' => 'Duplicate',
        'email' => $existing->email,
        'password' => 'password123',
    ]);

    $response->assertSessionHasErrors('email');
});

test('admins can update an agent', function () {
    $admin = User::factory()->admin()->create();
    $agent = User::factory()->create();

    $response = $this->actingAs($admin)->put("/users/{$agent->id}", [
        'name' => 'Updated Name',
        'email' => $agent->email,
    ]);

    $response->assertRedirect();
    expect($agent->fresh()->name)->toBe('Updated Name');
});

test('admins can delete an agent and their tickets are unassigned', function () {
    $admin = User::factory()->admin()->create();
    $agent = User::factory()->create();
    $ticket = Ticket::factory()->create(['assigned_to_id' => $agent->id]);

    $response = $this->actingAs($admin)->delete("/users/{$agent->id}");

    $response->assertRedirect();
    expect(User::find($agent->id))->toBeNull();
    expect($ticket->fresh()->assigned_to_id)->toBeNull();
});

test('admin users cannot be deleted', function () {
    $admin = User::factory()->admin()->create();
    $otherAdmin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->delete("/users/{$otherAdmin->id}");

    $response->assertForbidden();
    expect(User::find($otherAdmin->id))->not->toBeNull();
});
