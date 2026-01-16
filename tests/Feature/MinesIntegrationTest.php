<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use Illuminate\Support\Facades\Event; // Added this import
use App\Events\GameStateUpdated; // Assuming this event exists

class MinesIntegrationTest extends TestCase
{
    /**
     * A basic feature test example.
     */
    public function test_receive_state_broadcasts_event_with_ai_analysis(): void
    {
        Event::fake();

        // 1. Arrange: Prepare a valid payload
        $payload = [
            'tiles' => [], // Empty optimized grid
            'minesCount' => 3,
            'multiplier' => 1.0,
            'betAmount' => 10.0,
            'isActive' => true,
            'domSnapshot' => '<html>test</html>',
            'gemsFound' => 0
        ];

        // 2. Act: Send POST request
        $response = $this->postJson('/api/mines/state', $payload);

        // 3. Assert: Check response and broadcast
        $response->assertStatus(200);

        Event::assertDispatched(GameStateUpdated::class, function ($event) {
            $analysis = $event->data['analysis'];

            return isset($analysis['metrics']['cumulativeRisk'])
                && isset($analysis['metrics']['recommendation']['action'])
                && isset($analysis['aiStats']); // AI might be null if mocked/failed, but key should exist
        });
    }
}
