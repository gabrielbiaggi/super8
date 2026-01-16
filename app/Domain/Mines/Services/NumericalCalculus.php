<?php
declare(strict_types=1);

namespace App\Domain\Mines\Services;

use App\Domain\Mines\ValueObjects\DerivativeResult;
use Illuminate\Support\Collection;

/**
 * Implementacao de Calculo Numerico Avancado
 * Baseado em Calculo 1-4: Limites, Derivadas, Integrais, Series
 */
final class NumericalCalculus
{
    private const EPSILON = 1e-10;
    private const MAX_ITERATIONS = 1000;

    /**
     * DERIVADA PRIMEIRA - Taxa de variacao do risco
     * Usando diferenciacao central de 5 pontos (erro O(h^4))
     * f'(x) = [-f(x+2h) + 8f(x+h) - 8f(x-h) + f(x-2h)] / 12h
     */
    public function calculateFirstDerivative(int $mines, float $gems): DerivativeResult
    {
        $h = 0.001;

        $f = fn($g) => $this->riskFunction($mines, $g);

        $derivative = (
            -$f($gems + 2 * $h) +
            8 * $f($gems + $h) -
            8 * $f($gems - $h) +
            $f($gems - 2 * $h)
        ) / (12 * $h);

        // Erro estimado simplificado
        $error = abs($h ** 4);

        return new DerivativeResult(
            value: $derivative,
            error: $error,
            interpretation: $derivative > 0 ? 'RISCO_AUMENTANDO' : 'RISCO_DIMINUINDO'
        );
    }

    /**
     * DERIVADA SEGUNDA - Aceleracao do risco (concavidade)
     * f''(x) = [-f(x+2h) + 16f(x+h) - 30f(x) + 16f(x-h) - f(x-2h)] / 12h^2
     */
    public function calculateSecondDerivative(int $mines, float $gems): DerivativeResult
    {
        $h = 0.01;

        $f = fn($g) => $this->riskFunction($mines, $g);

        $derivative = (
            -$f($gems + 2 * $h) +
            16 * $f($gems + $h) -
            30 * $f($gems) +
            16 * $f($gems - $h) -
            $f($gems - 2 * $h)
        ) / (12 * $h * $h);

        $concavity = $derivative > 0 ? 'CONCAVA_CIMA_RISCO_ACELERA' : 'CONCAVA_BAIXO_RISCO_DESACELERA';

        return new DerivativeResult(
            value: $derivative,
            error: abs($h ** 4),
            interpretation: $concavity
        );
    }

    /**
     * INTEGRAL DEFINIDA - Risco acumulado usando Quadratura de Gauss-Legendre
     * Mais preciso que Simpson para funcoes suaves
     */
    public function calculateDefiniteIntegral(int $mines, float $gemsStart, float $gemsEnd): float
    {
        // Pontos e pesos de Gauss-Legendre (5 pontos)
        $points = [-0.9061798459, -0.5384693101, 0.0, 0.5384693101, 0.9061798459];
        $weights = [0.2369268851, 0.4786286705, 0.5688888889, 0.4786286705, 0.2369268851];

        $a = $gemsStart;
        $b = $gemsEnd;
        $sum = 0.0;

        for ($i = 0; $i < 5; $i++) {
            // Transformacao do intervalo [-1, 1] para [a, b]
            $x = (($b - $a) * $points[$i] + ($a + $b)) / 2;
            $sum += $weights[$i] * $this->riskFunction($mines, $x);
        }

        return (($b - $a) / 2) * $sum;
    }

    /**
     * SERIE DE TAYLOR - Previsao do risco para proximos N movimentos
     * f(x+h) ≈ f(x) + f'(x)h + f''(x)h^2/2!
     */
    public function taylorPrediction(int $mines, int $currentGems, int $movesAhead): array
    {
        $predictions = [];
        $x = (float) $currentGems;

        $f0 = $this->probabilityFunction(25, $mines, $x);
        $f1 = $this->calculateFirstDerivative($mines, $x)->value;
        $f2 = $this->calculateSecondDerivative($mines, $x)->value;

        for ($h = 1; $h <= $movesAhead; $h++) {
            // Taylor de 2a ordem para probabilidade de VITORIA (invertendo risco)
            // P(win) approx P(current) + P'(current)*h ...
            // Nota: Usamos derivadas da funcao de Risco acima, entao P(win) = 1 - Risco
            // f_prob = 1 - f_risk => f_prob' = -f_risk'

            $predictedRisk = $this->riskFunction($mines, $x) + ($f1 * $h) + ($f2 * $h * $h) / 2;
            $predictedProb = 1.0 - $predictedRisk;

            $predictions[] = [
                'move' => $currentGems + $h,
                'predicted_probability' => max(0, min(1, $predictedProb)),
                'confidence' => max(0, 1 - (0.15 * $h)), // Confianca cai com a distancia
            ];
        }

        return $predictions;
    }

    /**
     * GRADIENTE DESCENDENTE - Encontra o ponto otimo de cashout
     * Maximiza Expected Value: EV = P(win) * multiplier - P(loss)
     */
    public function findOptimalCashoutPoint(int $mines, float $initialBet): array
    {
        $learningRate = 0.5; // Taxa de aprendizado agressiva para este espaco discreto
        $gems = 1.0;
        $maxGems = 25 - $mines;

        $history = [];

        for ($iter = 0; $iter < self::MAX_ITERATIONS; $iter++) {
            $ev = $this->expectedValueFunction($mines, $gems, $initialBet);
            $gradient = $this->evGradient($mines, $gems, $initialBet);

            $history[] = ['gems' => $gems, 'ev' => $ev];

            // Criterio de parada
            if (abs($gradient) < 0.001 || $gems >= $maxGems - 1) {
                break;
            }

            $gems = min($maxGems - 0.1, max(1.0, $gems + $learningRate * $gradient));
        }

        // Encontra o maximo
        $optimal = collect($history)->sortByDesc('ev')->first();

        return [
            'optimal_gems' => (int) round($optimal['gems'] ?? 1),
            'expected_value' => $optimal['ev'] ?? 0,
            'iterations' => count($history),
        ];
    }

    // === Funcoes Auxiliares ===

    // Probabilidade de VITORIA na proxima gema
    private function probabilityFunction(int $n, int $m, float $g): float
    {
        if ($g >= $n - $m || $g >= $n)
            return 0.0;
        return ($n - $m - $g) / ($n - $g);
    }

    // Funcao de RISCO (Probabilidade de PERDA no proximo movimento)
    // Risco = 1 - P(vitoria) = M / (Total - Gems)
    private function riskFunction(int $mines, float $gems): float
    {
        $remaining = 25.0 - $gems;
        if ($remaining <= 0)
            return 1.0;
        return $mines / $remaining;
    }

    private function expectedValueFunction(int $mines, float $gems, float $bet): float
    {
        $multiplier = $this->calculateMultiplier((int) round($gems), $mines);

        // Probabilidade ACUMULADA de chegar ate aqui
        // P_acc(G) = P(1)*P(2)*...*P(G)
        // Simplificado: (25-M)! / (25-M-G)!  /  (25! / (25-G)!)
        // Mas para gradiente, usamos aproximacao local do EV do PROXIMO passo vs Parar

        // EV de PARAR agora = Bet * Multiplier
        // EV de CONTINUAR = (Bet * NextMultiplier * P(win)) - (Bet * P(lose))
        // Queremos maximizar o (EV Continuar - EV Parar)
        // Se positivo, continua. Se negativo, para.

        // Aqui simplificamos para Maximizar EV total do jogo
        $probSurvive = 1.0;
        for ($i = 0; $i < $gems; $i++) {
            $probSurvive *= $this->probabilityFunction(25, $mines, (float) $i);
        }

        return ($probSurvive * $multiplier * $bet) - ((1 - $probSurvive) * $bet);
    }

    private function evGradient(int $mines, float $gems, float $bet): float
    {
        $h = 0.01;
        return ($this->expectedValueFunction($mines, $gems + $h, $bet)
            - $this->expectedValueFunction($mines, $gems - $h, $bet)) / (2 * $h);
    }

    private function calculateMultiplier(int $gemsRevealed, int $mines): float
    {
        $houseEdge = 0.01;
        $product = 1.0;
        for ($i = 0; $i < $gemsRevealed; $i++) {
            $denominator = (25.0 - $i);
            if ($denominator <= 0)
                break;
            $product *= (25.0 - $mines - $i) / $denominator;
        }
        return $product > 0 ? (1.0 / $product) * (1.0 - $houseEdge) : 0.0;
    }
}
