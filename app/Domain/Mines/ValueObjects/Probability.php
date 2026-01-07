<?php

declare(strict_types=1);

namespace App\Domain\Mines\ValueObjects;

final class Probability
{
    public function __construct(
        public readonly float $value,
        public readonly array $confidence,
    ) {}

    public function toArray(): array
    {
        return [
            'value' => $this->value,
            'confidence' => $this->confidence,
        ];
    }

    public function percentage(): float
    {
        return $this->value * 100;
    }

    public function isHighRisk(): bool
    {
        return $this->value < 0.5;
    }

    public function isSafe(): bool
    {
        return $this->value > 0.8;
    }
}
