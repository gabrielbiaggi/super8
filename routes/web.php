<?php

use App\Http\Controllers\Mines\DashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect('/mines');
});

Route::get('/mines', [DashboardController::class, 'index'])->name('mines.dashboard');
