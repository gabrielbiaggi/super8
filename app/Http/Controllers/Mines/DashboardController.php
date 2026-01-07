<?php

declare(strict_types=1);

namespace App\Http\Controllers\Mines;

use Inertia\Inertia;
use Inertia\Response;

final class DashboardController
{
    public function index(): Response
    {
        return Inertia::render('Mines/Dashboard', [
            'initialConfig' => [
                'wsHost' => config('reverb.apps.apps.0.host', 'localhost'),
                'wsPort' => config('reverb.apps.apps.0.port', 8080),
                'wsKey' => config('reverb.apps.apps.0.key', 'super8'),
            ],
        ]);
    }
}
