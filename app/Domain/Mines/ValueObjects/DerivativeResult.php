<?php
declare(strict_types=1);

namespace App\Domain\Mines\ValueObjects;

final class DerivativeResult
{
    public function __construct(
        public readonly float $value,
        public readonly float $error,
        public readonly string $interpretation
    ) {
    }

    public function toArray(): array
    {
        return [
            'value' => $this->value,
            'error' => $this->error,
            'interpretation' => $this->interpretation,
        ];
    }
}
