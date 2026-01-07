<?php

use App\Http\Controllers\Mines\WebSocketController;
use Illuminate\Support\Facades\Route;

Route::prefix('mines')->group(function () {
    Route::post('/state', [WebSocketController::class, 'receiveState'])->name('mines.state');
    Route::post('/simulate', [WebSocketController::class, 'simulate'])->name('mines.simulate');
    Route::get('/analysis', [WebSocketController::class, 'getAnalysis'])->name('mines.analysis');
});
