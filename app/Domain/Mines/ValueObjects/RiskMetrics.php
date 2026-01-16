<?php

declare(strict_types=1);

namespace App\Domain\Mines\ValueObjects;

final class RiskMetrics
{
    public function __construct(
        public readonly float $cumulativeRisk,
        public readonly float $riskDerivative,
        public readonly float $expectedUtility,
        public readonly float $kellyOptimalBet,
        public readonly string $recommendation,
        public readonly string $recommendationMessage,
        public readonly float $recommendationConfidence,
    ) {
    }

    public function toArray(): array
    {
        return [
            'cumulativeRisk' => $this->cumulativeRisk,
            'riskDerivative' => $this->riskDerivative,
            'expectedUtility' => $this->expectedUtility,
            'kellyOptimalBet' => $this->kellyOptimalBet,
            'recommendation' => [
                'action' => $this->recommendation,
                'message' => $this->recommendationMessage,
                'confidence' => $this->recommendationConfidence,
            ],
        ];
    }

    public function isPositiveExpectedValue(): bool
    {
        return $this->expectedUtility > 0;
    }

    public function riskLevel(): string
    {
        return match (true) {
            $this->cumulativeRisk < 0.3 => 'LOW',
            $this->cumulativeRisk < 0.6 => 'MEDIUM',
            default => 'HIGH',
        };
    }
}
