<?php

declare(strict_types=1);

namespace App\Http\Controllers\Mines;

use App\Domain\Mines\Events\GameStateUpdated;
use App\Domain\Mines\Services\MonteCarloSimulator;
use App\Domain\Mines\Services\ProbabilityEngine;
use App\Domain\Mines\ValueObjects\GridState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class WebSocketController
{
    public function __construct(
        private readonly ProbabilityEngine $probabilityEngine,
        private readonly MonteCarloSimulator $simulator,
        private readonly \App\Services\PerplexityService $perplexityService,
    ) {
    }

    public function receiveState(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tiles' => 'required|array',
            'minesCount' => 'required|integer|min:1|max:24',
            'multiplier' => 'required|numeric',
            'betAmount' => 'required|numeric',
            'isActive' => 'required|boolean',
            'domSnapshot' => 'required|string',
        ]);

        $gridState = GridState::fromArray($data);

        // 1. Motor Matematico (The Brain - Math Part)
        $metrics = $this->probabilityEngine->calculateAllMetrics($gridState);
        $probability = $this->probabilityEngine->calculateNextMoveProbability(
            $gridState->minesCount,
            $gridState->gemsFound
        );

        // 2. Motor AI (The Brain - Logic Part)
        // Apenas chama AI se o jogo estiver ativo para economizar recursos
        $aiAnalysis = $data['isActive'] ? $this->perplexityService->analyzeGameState(
            $gridState->toArray(),
            $metrics->toArray() // Metrics ja contem todas as analises matematicas
        ) : null;

        // 3. Broadcast para o Dashboard (Reflection)
        broadcast(new GameStateUpdated([
            'gridState' => $gridState->toArray(),
            'domSnapshot' => $data['domSnapshot'],
            'analysis' => [
                'nextMoveProbability' => $probability->toArray(),
                'metrics' => $metrics->toArray(), // Inclui Risco, Derivada, Kelly, etc.
                'aiStats' => $aiAnalysis,
            ],
        ]))->toOthers();

        return response()->json(['status' => 'processed']);
    }

    public function simulate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'minesCount' => 'required|integer|min:1|max:24',
            'targetMoves' => 'required|array',
            'simulations' => 'integer|min:100|max:100000',
        ]);

        $results = $this->simulator->simulateStrategy(
            $data['minesCount'],
            $data['targetMoves'],
            $data['simulations'] ?? 10000
        );

        return response()->json([
            'status' => 'success',
            'results' => $results,
        ]);
    }

    public function getAnalysis(Request $request): JsonResponse
    {
        $data = $request->validate([
            'minesCount' => 'required|integer|min:1|max:24',
            'gemsFound' => 'required|integer|min:0|max:24',
            'betAmount' => 'numeric',
            'multiplier' => 'numeric',
        ]);

        $gridState = new GridState(
            tiles: [],
            minesCount: $data['minesCount'],
            multiplier: $data['multiplier'] ?? 1.0,
            betAmount: $data['betAmount'] ?? 0.0,
            isActive: true,
            gemsFound: $data['gemsFound']
        );

        $metrics = $this->probabilityEngine->calculateAllMetrics($gridState);

        return response()->json([
            'metrics' => $metrics->toArray(),
            'survivalChance' => $this->simulator->survivalProbability(
                $gridState->minesCount,
                $gridState->gemsFound + 1
            ),
            'aiAnalysis' => $this->perplexityService->analyzeGameState(
                $gridState->toArray(),
                $metrics->toArray()
            ),
        ]);
    }
}

