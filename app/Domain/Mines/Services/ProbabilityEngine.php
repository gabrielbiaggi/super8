<?php

declare(strict_types=1);

namespace App\Domain\Mines\Services;

use App\Domain\Mines\ValueObjects\GridState;
use App\Domain\Mines\ValueObjects\Probability;
use App\Domain\Mines\ValueObjects\RiskMetrics;

final class ProbabilityEngine
{
    private const TOTAL_TILES = 25;

    public function __construct(
        private readonly NumericalCalculus $calculus
    ) {
    }

    /**
     * Probabilidade basica do proximo movimento
     * P(gem) = (25 - M - G) / (25 - G)
     */
    public function calculateNextMoveProbability(int $minesCount, int $gemsFound): Probability
    {
        $remainingTiles = self::TOTAL_TILES - $gemsFound;
        $remainingGems = (self::TOTAL_TILES - $minesCount) - $gemsFound;

        $probability = $remainingTiles > 0 ? $remainingGems / $remainingTiles : 0.0;

        return new Probability($probability, $this->calculateConfidenceInterval($probability, $remainingTiles));
    }

    /**
     * Integral de risco acumulado usando Calculo Numerico (Gauss-Legendre)
     */
    public function calculateCumulativeRisk(GridState $state): float
    {
        // Integral de risco de 0 ate gemsFound
        return $this->calculus->calculateDefiniteIntegral(
            $state->minesCount,
            0.0,
            (float) $state->gemsFound
        );
    }

    /**
     * Derivada do risco (Velocidade do risco)
     */
    public function calculateRiskDerivative(GridState $state): float
    {
        return $this->calculus->calculateFirstDerivative(
            $state->minesCount,
            (float) $state->gemsFound
        )->value;
    }

    /**
     * Predicao de Taylor para os proximos 3 movimentos
     */
    public function getRiskPredictions(GridState $state): array
    {
        return $this->calculus->taylorPrediction(
            $state->minesCount,
            $state->gemsFound,
            3
        );
    }

    /**
     * Funcao de utilidade esperada (Von Neumann-Morgenstern)
     * EU = Sum(p_i * U(x_i))
     */
    public function calculateExpectedUtility(GridState $state, float $betAmount, float $multiplier): float
    {
        $pWin = $this->calculateNextMoveProbability($state->minesCount, $state->gemsFound)->value;
        $pLose = 1 - $pWin;

        $utilityWin = $this->utilityFunction($betAmount * $multiplier);
        $utilityLose = $this->utilityFunction(-$betAmount);

        return ($pWin * $utilityWin) + ($pLose * $utilityLose);
    }

    /**
     * Kelly Criterion para tamanho otimo de aposta
     * f* = (bp - q) / b
     */
    public function kellyOptimalBet(float $multiplier, float $winProbability): float
    {
        $b = $multiplier - 1;
        $p = $winProbability;
        $q = 1 - $p;

        if ($b <= 0) {
            return 0.0;
        }

        $kelly = ($b * $p - $q) / $b;

        return max(0.0, min($kelly, 0.25)); // Cap em 25% da banca
    }

    /**
     * Calcula todas as metricas de risco para um estado
     */
    public function calculateAllMetrics(GridState $state): RiskMetrics
    {
        $probability = $this->calculateNextMoveProbability($state->minesCount, $state->gemsFound);
        $cumulativeRisk = $this->calculateCumulativeRisk($state);
        $riskDerivative = $this->calculateRiskDerivative($state);
        $expectedUtility = $this->calculateExpectedUtility($state, $state->betAmount, $state->multiplier);
        $kellyBet = $this->kellyOptimalBet($state->multiplier, $probability->value);
        $predictions = $this->getRiskPredictions($state);

        $recommendationAction = $this->generateRecommendationAction($probability->value, $expectedUtility);
        $recommendationMessage = $this->getRecommendationMessage($recommendationAction);
        $recommendationConfidence = $this->calculateRecommendationConfidence($probability->value, $expectedUtility);

        return new RiskMetrics(
            cumulativeRisk: $cumulativeRisk,
            riskDerivative: $riskDerivative,
            expectedUtility: $expectedUtility,
            kellyOptimalBet: $kellyBet,
            recommendation: $recommendationAction,
            recommendationMessage: $recommendationMessage,
            recommendationConfidence: $recommendationConfidence,
        );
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

    private function calculateRecommendationConfidence(float $probability, float $expectedUtility): float
    {
        return (float) min($probability, abs($expectedUtility));
    }

    /**
     * Calcula probabilidade para cada posicao nao revelada
     */
    public function calculatePositionalProbabilities(GridState $state): array
    {
        $unrevealedPositions = $state->getUnrevealedPositions();
        $baseProbability = $this->calculateNextMoveProbability($state->minesCount, $state->gemsFound)->value;

        // Note: Em Mines sem padroes viciados, a probabilidade é uniforme para desconhecidos.
        // Se tivessemos Monte Carlo com historico viciado, aqui ajustariamos.

        $probabilities = [];
        foreach ($unrevealedPositions as $position) {
            $probabilities[$position] = $baseProbability;
        }

        return $probabilities;
    }

    private function utilityFunction(float $x): float
    {
        // Funcao de utilidade logaritmica (aversao ao risco)
        return $x > 0 ? log(1 + $x) : -log(1 - $x);
    }

    private function calculateConfidenceInterval(float $p, int $n): array
    {
        if ($n <= 0) {
            return ['lower' => 0.0, 'upper' => 1.0];
        }

        $z = 1.96; // 95% confidence
        $se = sqrt(($p * (1 - $p)) / $n);

        return [
            'lower' => max(0.0, $p - $z * $se),
            'upper' => min(1.0, $p + $z * $se),
        ];
    }

    private function generateRecommendationAction(float $probability, float $expectedUtility): string
    {
        return match (true) {
            $probability > 0.85 && $expectedUtility > 0 => 'CONTINUAR',
            $probability > 0.70 && $expectedUtility > 0 => 'CONSIDERAR',
            $probability > 0.50 => 'RISCO_MEDIO',
            default => 'PARAR_RETIRAR',
        };
    }
}
