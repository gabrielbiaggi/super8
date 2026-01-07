<?php

declare(strict_types=1);

namespace App\Domain\Mines\ValueObjects;

final class GridState
{
    public function __construct(
        public readonly array $tiles,
        public readonly int $minesCount,
        public readonly float $multiplier,
        public readonly float $betAmount,
        public readonly bool $isActive,
        public readonly int $gemsFound,
    ) {}

    public static function fromArray(array $data): self
    {
        $tiles = $data['tiles'] ?? [];
        $gemsFound = 0;

        foreach ($tiles as $tile) {
            if (isset($tile['isRevealed']) && $tile['isRevealed'] &&
                isset($tile['isGem']) && $tile['isGem']) {
                $gemsFound++;
            }
        }

        return new self(
            tiles: $tiles,
            minesCount: (int) ($data['minesCount'] ?? 3),
            multiplier: (float) ($data['multiplier'] ?? 1.0),
            betAmount: (float) ($data['betAmount'] ?? 0.0),
            isActive: (bool) ($data['isActive'] ?? false),
            gemsFound: $gemsFound,
        );
    }

    public function toArray(): array
    {
        return [
            'tiles' => $this->tiles,
            'minesCount' => $this->minesCount,
            'multiplier' => $this->multiplier,
            'betAmount' => $this->betAmount,
            'isActive' => $this->isActive,
            'gemsFound' => $this->gemsFound,
        ];
    }

    public function remainingTiles(): int
    {
        return 25 - $this->gemsFound;
    }

    public function remainingGems(): int
    {
        return (25 - $this->minesCount) - $this->gemsFound;
    }

    public function getRevealedPositions(): array
    {
        $revealed = [];
        foreach ($this->tiles as $tile) {
            if ($tile['isRevealed'] ?? false) {
                $revealed[] = $tile['index'];
            }
        }

        return $revealed;
    }

    public function getUnrevealedPositions(): array
    {
        $unrevealed = [];
        foreach ($this->tiles as $tile) {
            if (! ($tile['isRevealed'] ?? false)) {
                $unrevealed[] = $tile['index'];
            }
        }

        return $unrevealed;
    }
}
