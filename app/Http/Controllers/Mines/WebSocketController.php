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
    ) {}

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

        // Calculos matematicos
        $probability = $this->probabilityEngine->calculateNextMoveProbability(
            $gridState->minesCount,
            $gridState->gemsFound
        );

        $cumulativeRisk = $this->probabilityEngine->calculateCumulativeRisk($gridState);
        $riskDerivative = $this->probabilityEngine->calculateRiskDerivative($gridState);
        $expectedUtility = $this->probabilityEngine->calculateExpectedUtility(
            $gridState,
            $data['betAmount'],
            $data['multiplier']
        );
        $kellyBet = $this->probabilityEngine->kellyOptimalBet(
            $data['multiplier'],
            $probability->value
        );

        // Broadcast para o dashboard
        broadcast(new GameStateUpdated([
            'gridState' => $gridState->toArray(),
            'domSnapshot' => $data['domSnapshot'],
            'analysis' => [
                'nextMoveProbability' => $probability->toArray(),
                'cumulativeRisk' => $cumulativeRisk,
                'riskDerivative' => $riskDerivative,
                'expectedUtility' => $expectedUtility,
                'kellyOptimalBet' => $kellyBet,
                'recommendation' => $this->generateRecommendation($probability->value, $expectedUtility),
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
            betAmount: $data['betAmount'] ?? 0,
            isActive: true,
            gemsFound: $data['gemsFound']
        );

        $probability = $this->probabilityEngine->calculateNextMoveProbability(
            $gridState->minesCount,
            $gridState->gemsFound
        );

        $metrics = $this->probabilityEngine->calculateAllMetrics($gridState);

        return response()->json([
            'probability' => $probability->toArray(),
            'metrics' => $metrics->toArray(),
            'survivalChance' => $this->simulator->survivalProbability(
                $gridState->minesCount,
                $gridState->gemsFound + 1
            ),
            'optimalMoves' => $this->simulator->optimalMoves($gridState->minesCount),
        ]);
    }

    private function generateRecommendation(float $probability, float $expectedUtility): array
    {
        $action = match (true) {
            $probability > 0.85 && $expectedUtility > 0 => 'CONTINUAR',
            $probability > 0.70 && $expectedUtility > 0 => 'CONSIDERAR',
            $probability > 0.50 => 'RISCO_MEDIO',
            default => 'PARAR_RETIRAR',
        };

        return [
            'action' => $action,
            'confidence' => min($probability, abs($expectedUtility)),
            'message' => $this->getRecommendationMessage($action),
        ];
    }

    private function getRecommendationMessage(string $action): string
    {
        return match ($action) {
            'CONTINUAR' => 'Probabilidade favorável. Pode continuar.',
            'CONSIDERAR' => 'Risco aceitável, mas considere retirar.',
            'RISCO_MEDIO' => 'Risco elevado. Retirar é recomendado.',
            'PARAR_RETIRAR' => 'PARE! Probabilidade desfavorável.',
        };
    }
}
