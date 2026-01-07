<?php

declare(strict_types=1);

namespace App\Domain\Mines\Services;

use App\Domain\Mines\ValueObjects\GridState;
use App\Domain\Mines\ValueObjects\Probability;
use App\Domain\Mines\ValueObjects\RiskMetrics;

final class ProbabilityEngine
{
    private const TOTAL_TILES = 25;

    /**
     * Probabilidade basica do proximo movimento
     * P(gem) = (25 - M - G) / (25 - G)
     */
    public function calculateNextMoveProbability(int $minesCount, int $gemsFound): Probability
    {
        $remainingTiles = self::TOTAL_TILES - $gemsFound;
        $remainingGems = (self::TOTAL_TILES - $minesCount) - $gemsFound;

        $probability = $remainingTiles > 0 ? $remainingGems / $remainingTiles : 0;

        return new Probability($probability, $this->calculateConfidenceInterval($probability, $remainingTiles));
    }

    /**
     * Integral de risco acumulado usando Trapezio Numerico
     * Integral de 0 ate k de f(x) onde f(x) = taxa de risco
     */
    public function calculateCumulativeRisk(GridState $state): float
    {
        $n = $state->gemsFound;
        $h = 1.0; // Intervalo

        $sum = 0.0;
        for ($i = 0; $i <= $n; $i++) {
            $fi = $this->riskFunction($state->minesCount, $i);
            $weight = ($i === 0 || $i === $n) ? 1 : 2;
            $sum += $weight * $fi;
        }

        return ($h / 2) * $sum;
    }

    /**
     * Derivada do risco em relacao ao numero de gemas reveladas
     * dR/dG = lim(h->0) [R(G+h) - R(G)] / h
     */
    public function calculateRiskDerivative(GridState $state): float
    {
        $h = 0.0001;
        $rCurrent = $this->riskFunction($state->minesCount, $state->gemsFound);
        $rNext = $this->riskFunction($state->minesCount, $state->gemsFound + $h);

        return ($rNext - $rCurrent) / $h;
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
            return 0;
        }

        $kelly = ($b * $p - $q) / $b;

        return max(0, min($kelly, 0.25)); // Cap em 25% da banca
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

        $recommendation = $this->generateRecommendationAction($probability->value, $expectedUtility);

        return new RiskMetrics(
            cumulativeRisk: $cumulativeRisk,
            riskDerivative: $riskDerivative,
            expectedUtility: $expectedUtility,
            kellyOptimalBet: $kellyBet,
            recommendation: $recommendation,
        );
    }

    /**
     * Calcula probabilidade para cada posicao nao revelada
     */
    public function calculatePositionalProbabilities(GridState $state): array
    {
        $unrevealedPositions = $state->getUnrevealedPositions();
        $baseProbability = $this->calculateNextMoveProbability($state->minesCount, $state->gemsFound)->value;

        $probabilities = [];
        foreach ($unrevealedPositions as $position) {
            // Probabilidade uniforme para posicoes nao reveladas
            $probabilities[$position] = $baseProbability;
        }

        return $probabilities;
    }

    private function riskFunction(int $mines, float $gems): float
    {
        $remaining = self::TOTAL_TILES - $gems;

        return $remaining > 0 ? $mines / $remaining : 1.0;
    }

    private function utilityFunction(float $x): float
    {
        // Funcao de utilidade logaritmica (aversao ao risco)
        return $x > 0 ? log(1 + $x) : -log(1 - $x);
    }

    private function calculateConfidenceInterval(float $p, int $n): array
    {
        if ($n <= 0) {
            return ['lower' => 0, 'upper' => 1];
        }

        $z = 1.96; // 95% confidence
        $se = sqrt(($p * (1 - $p)) / $n);

        return [
            'lower' => max(0, $p - $z * $se),
            'upper' => min(1, $p + $z * $se),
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
