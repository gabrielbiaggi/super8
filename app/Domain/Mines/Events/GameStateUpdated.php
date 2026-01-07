<?php

declare(strict_types=1);

namespace App\Domain\Mines\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class GameStateUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public readonly array $data,
    ) {}

    public function broadcastOn(): Channel
    {
        return new Channel('mines.global');
    }

    public function broadcastAs(): string
    {
        return 'GameStateUpdated';
    }

    public function broadcastWith(): array
    {
        return $this->data;
    }
}
