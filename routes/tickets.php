<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TicketController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('tickets', [TicketController::class, 'index'])->name('tickets.index');
    Route::get('tickets/{ticket}', [TicketController::class, 'show'])->name('tickets.show');
    Route::patch('tickets/{ticket}', [TicketController::class, 'update'])->name('tickets.update');
    Route::post('tickets/{ticket}/replies', [TicketController::class, 'storeReply'])->name('tickets.replies.store');

    Route::middleware(array_filter([app()->isProduction() ? 'throttle:ai' : null]))->group(function () {
        Route::post('tickets/{ticket}/summarize', [TicketController::class, 'summarize'])->name('tickets.summarize');
        Route::post('tickets/{ticket}/polish', [TicketController::class, 'polish'])->name('tickets.polish');
    });
});
