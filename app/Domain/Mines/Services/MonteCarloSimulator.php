<?php

declare(strict_types=1);

namespace App\Domain\Mines\Services;

final class MonteCarloSimulator
{
    private const DEFAULT_SIMULATIONS = 10000;

    /**
     * Simula N jogos completos para estimar distribuicao de resultados
     */
    public function simulateStrategy(
        int $minesCount,
        array $targetMoves,
        int $simulations = self::DEFAULT_SIMULATIONS
    ): array {
        $wins = 0;
        $losses = 0;
        $results = [];

        for ($i = 0; $i < $simulations; $i++) {
            $minePositions = $this->generateRandomMines($minesCount);
            $survived = $this->executeStrategy($targetMoves, $minePositions);

            if ($survived) {
                $wins++;
            } else {
                $losses++;
            }

            $results[] = $survived ? 1 : 0;
        }

        return [
            'win_rate' => $wins / $simulations,
            'loss_rate' => $losses / $simulations,
            'confidence_95' => $this->calculateWilsonInterval($wins, $simulations),
            'expected_value' => $this->calculateEV($wins, $simulations, count($targetMoves), $minesCount),
            'variance' => $this->calculateVariance($results),
            'sharpe_ratio' => $this->calculateSharpeRatio($results),
            'simulations_count' => $simulations,
            'wins' => $wins,
            'losses' => $losses,
        ];
    }

    /**
     * Simula multiplas estrategias e compara
     */
    public function compareStrategies(int $minesCount, array $strategies): array
    {
        $comparisons = [];

        foreach ($strategies as $name => $moves) {
            $comparisons[$name] = $this->simulateStrategy($minesCount, $moves);
        }

        // Ordena por expected value
        uasort($comparisons, fn ($a, $b) => $b['expected_value'] <=> $a['expected_value']);

        return $comparisons;
    }

    /**
     * Calcula probabilidade de sobreviver N movimentos
     */
    public function survivalProbability(int $minesCount, int $moves): float
    {
        $product = 1.0;

        for ($i = 0; $i < $moves; $i++) {
            $remainingTiles = 25 - $i;
            $remainingGems = (25 - $minesCount) - $i;

            if ($remainingTiles <= 0 || $remainingGems < 0) {
                return 0.0;
            }

            $product *= $remainingGems / $remainingTiles;
        }

        return $product;
    }

    /**
     * Encontra o numero otimo de movimentos para um dado risco
     */
    public function optimalMoves(int $minesCount, float $targetSurvivalRate = 0.5): int
    {
        $moves = 0;
        $currentSurvival = 1.0;

        while ($currentSurvival > $targetSurvivalRate && $moves < (25 - $minesCount)) {
            $moves++;
            $currentSurvival = $this->survivalProbability($minesCount, $moves);
        }

        return max(0, $moves - 1);
    }

    /**
     * Gera grid aleatorio de minas
     */
    private function generateRandomMines(int $count): array
    {
        $positions = range(0, 24);
        shuffle($positions);

        return array_slice($positions, 0, $count);
    }

    private function executeStrategy(array $moves, array $mines): bool
    {
        foreach ($moves as $move) {
            if (in_array($move, $mines, true)) {
                return false;
            }
        }

        return true;
    }

    private function calculateWilsonInterval(int $wins, int $total): array
    {
        if ($total <= 0) {
            return ['lower' => 0, 'upper' => 1];
        }

        $z = 1.96;
        $p = $wins / $total;
        $n = $total;

        $denominator = 1 + ($z * $z / $n);
        $center = $p + ($z * $z / (2 * $n));
        $spread = $z * sqrt(($p * (1 - $p) / $n) + ($z * $z / (4 * $n * $n)));

        return [
            'lower' => ($center - $spread) / $denominator,
            'upper' => ($center + $spread) / $denominator,
        ];
    }

    private function calculateEV(int $wins, int $total, int $moves, int $mines): float
    {
        $multiplier = $this->calculateMultiplier($moves, $mines);
        $pWin = $wins / $total;

        return ($pWin * $multiplier) - (1 - $pWin);
    }

    private function calculateMultiplier(int $gemsRevealed, int $mines): float
    {
        if ($gemsRevealed <= 0) {
            return 1.0;
        }

        // Formula aproximada do multiplicador Stake Mines
        $houseEdge = 0.01;
        $product = 1.0;

        for ($i = 0; $i < $gemsRevealed; $i++) {
            $numerator = 25 - $mines - $i;
            $denominator = 25 - $i;

            if ($denominator <= 0 || $numerator <= 0) {
                break;
            }

            $product *= $numerator / $denominator;
        }

        return $product > 0 ? (1 / $product) * (1 - $houseEdge) : 1.0;
    }

    private function calculateVariance(array $results): float
    {
        if (count($results) === 0) {
            return 0;
        }

        $mean = array_sum($results) / count($results);
        $squaredDiffs = array_map(fn ($x) => pow($x - $mean, 2), $results);

        return array_sum($squaredDiffs) / count($results);
    }

    private function calculateSharpeRatio(array $results): float
    {
        if (count($results) === 0) {
            return 0;
        }

        $mean = array_sum($results) / count($results);
        $stdDev = sqrt($this->calculateVariance($results));

        return $stdDev > 0 ? $mean / $stdDev : 0;
    }
}
