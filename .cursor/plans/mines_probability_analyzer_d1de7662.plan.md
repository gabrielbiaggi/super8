---
name: Super8
overview: Sistema de análise probabilística para Mines. Frontend 100% Vue 3/Inertia. Extensão Chrome para stake.bet.br e stake.com. Backend Laravel 12 com Reverb WebSocket. SQLite local temporário.
todos:
  - id: setup-laravel
    content: Criar projeto Laravel 12 com Inertia/Vue 3 e Reverb
    status: done
  - id: math-engine
    content: Implementar ProbabilityEngine e MonteCarloSimulator
    status: done
    dependencies:
      - setup-laravel
  - id: browser-extension
    content: Criar extensao Chrome/Firefox com content script
    status: done
    dependencies:
      - setup-laravel
  - id: websocket-bridge
    content: Configurar Laravel Reverb e ponte WebSocket
    status: done
    dependencies:
      - setup-laravel
  - id: dashboard-ui
    content: Criar dashboard Vue 3 com GridClone e overlays
    status: done
    dependencies:
      - websocket-bridge
      - math-engine
  - id: dom-selectors
    content: Mapear seletores DOM exatos da Stake (tarefa manual)
    status: pending
    dependencies:
      - browser-extension
  - id: integration-test
    content: "Testar fluxo completo: Extension -> Reverb -> Dashboard"
    status: pending
    dependencies:
      - dashboard-ui
      - dom-selectors
---

# Mines Probability Analyzer - Plano de Implementacao

## Arquitetura Geral

```mermaid
flowchart TB
    subgraph BrowserLayer [Navegador do Usuario]
        StakePage[Stake Mines Page]
        Extension[Browser Extension]
        StakePage -->|MutationObserver| Extension
    end

    subgraph BackendLayer [Laravel Backend]
        Reverb[Laravel Reverb WebSocket]
        MathEngine[Math Engine Service]
        GameState[Game State Repository]
    end

    subgraph FrontendLayer [Dashboard Inertia]
        DOMClone[DOM Clone Renderer]
        ProbDisplay[Probability Overlay]
        SimEngine[Simulation Engine]
    end

    Extension -->|WebSocket JSON| Reverb
    Reverb -->|Broadcast| DOMClone
    DOMClone --> ProbDisplay
    MathEngine -->|Real-time Calc| ProbDisplay
    SimEngine -->|Virtual Moves| MathEngine
```

---

## Fase 1: Setup do Projeto Laravel

### 1.1 Criar projeto Laravel 12 com Inertia/Vue 3

```bash
composer create-project laravel/laravel mines-analyzer
cd mines-analyzer
composer require laravel/reverb inertiajs/inertia-laravel
npm install @inertiajs/vue3 vue@3 @vitejs/plugin-vue
php artisan reverb:install
```

### 1.2 Estrutura de Pastas Proposta

```javascript
mines-analyzer/
├── app/
│   ├── Domain/
│   │   └── Mines/
│   │       ├── Services/
│   │       │   ├── ProbabilityEngine.php      # Motor matematico principal
│   │       │   ├── MonteCarloSimulator.php    # Simulacoes Monte Carlo
│   │       │   └── RiskDerivativeService.php  # Derivadas de risco
│   │       ├── ValueObjects/
│   │       │   ├── GridState.php              # Estado do grid 5x5
│   │       │   ├── Probability.php            # Value Object probabilidade
│   │       │   └── RiskMetrics.php            # Metricas de risco
│   │       └── Events/
│   │           └── GameStateUpdated.php       # Evento broadcast
│   ├── Http/Controllers/
│   │   └── Mines/
│   │       ├── DashboardController.php
│   │       └── WebSocketController.php
│   └── Services/
│       └── DOMParserService.php               # Parser do DOM recebido
├── resources/js/
│   ├── Pages/Mines/
│   │   └── Dashboard.vue                      # Pagina principal
│   ├── Components/Mines/
│   │   ├── GridClone.vue                      # Espelho do grid
│   │   ├── ProbabilityOverlay.vue             # Overlay de probabilidades
│   │   ├── SimulationPanel.vue                # Painel de simulacao
│   │   └── RiskGauge.vue                      # Medidor de risco
│   └── Composables/
│       ├── useMinesWebSocket.ts               # Conexao WebSocket
│       ├── useProbabilityEngine.ts            # Motor client-side
│       └── useSimulation.ts                   # Logica de simulacao
└── browser-extension/
    ├── manifest-chrome.json                   # Manifest V3 Chrome
    ├── manifest-firefox.json                  # Manifest Firefox
    ├── content.js                             # Script de captura DOM
    ├── background.js                          # Service Worker
    └── popup/                                 # UI da extensao
```

---

## Fase 2: Motor Matematico (Brain)

### 2.1 ProbabilityEngine - Calculo Combinatorio + Integrais

```php
// app/Domain/Mines/Services/ProbabilityEngine.php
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

        $probability = $remainingGems / $remainingTiles;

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

        $kelly = ($b * $p - $q) / $b;
        return max(0, min($kelly, 0.25)); // Cap em 25% da banca
    }

    private function riskFunction(int $mines, float $gems): float
    {
        $remaining = self::TOTAL_TILES - $gems;
        return $mines / max($remaining, 1);
    }

    private function utilityFunction(float $x): float
    {
        // Funcao de utilidade logaritmica (aversao ao risco)
        return $x > 0 ? log(1 + $x) : -log(1 - $x);
    }

    private function calculateConfidenceInterval(float $p, int $n): array
    {
        $z = 1.96; // 95% confidence
        $se = sqrt(($p * (1 - $p)) / $n);
        return [
            'lower' => max(0, $p - $z * $se),
            'upper' => min(1, $p + $z * $se),
        ];
    }
}
```

### 2.2 MonteCarloSimulator - Simulacao de Cenarios

```php
// app/Domain/Mines/Services/MonteCarloSimulator.php
declare(strict_types=1);

namespace App\Domain\Mines\Services;

final class MonteCarloSimulator
{
    private const SIMULATIONS = 10000;

    /**
    * Simula N jogos completos para estimar distribuicao de resultados
     */
    public function simulateStrategy(
        int $minesCount,
        array $targetMoves,
        int $simulations = self::SIMULATIONS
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

            $results[] = $survived;
        }

        return [
            'win_rate' => $wins / $simulations,
            'loss_rate' => $losses / $simulations,
            'confidence_95' => $this->calculateWilsonInterval($wins, $simulations),
            'expected_value' => $this->calculateEV($wins, $simulations, count($targetMoves), $minesCount),
            'variance' => $this->calculateVariance($results),
            'sharpe_ratio' => $this->calculateSharpeRatio($results),
        ];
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
        // Formula aproximada do multiplicador Stake Mines
        $houseEdge = 0.01;
        $product = 1.0;
        for ($i = 0; $i < $gemsRevealed; $i++) {
            $product *= (25 - $mines - $i) / (25 - $i);
        }
        return (1 / $product) * (1 - $houseEdge);
    }

    private function calculateVariance(array $results): float
    {
        $mean = array_sum($results) / count($results);
        $squaredDiffs = array_map(fn($x) => pow($x - $mean, 2), $results);
        return array_sum($squaredDiffs) / count($results);
    }

    private function calculateSharpeRatio(array $results): float
    {
        $mean = array_sum($results) / count($results);
        $stdDev = sqrt($this->calculateVariance($results));
        return $stdDev > 0 ? $mean / $stdDev : 0;
    }
}
```

---

## Fase 3: Browser Extension (Chrome + Firefox)

### 3.1 Manifest Chrome V3

```json
{
  "manifest_version": 3,
  "name": "Mines Analyzer",
  "version": "1.0.0",
  "description": "Analise probabilistica para Mines",
  "permissions": ["activeTab", "storage"],
  "host_permissions": ["*://stake.com/*", "*://*.stake.com/*"],
  "background": {
    "service_worker": "background.js"
  },
  "content_scripts": [
    {
      "matches": [
        "*://stake.com/*/casino/games/mines*",
        "*://*.stake.com/*/casino/games/mines*"
      ],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ],
  "action": {
    "default_popup": "popup/index.html",
    "default_icon": "icon48.png"
  }
}
```

### 3.2 Content Script - Captura DOM Read-Only

```javascript
// browser-extension/content.js
(function () {
  "use strict";

  // Configuracao WebSocket para seu servidor Laravel Reverb
  const WS_URL = "ws://localhost:8080/app/mines-analyzer";
  let socket = null;
  let reconnectAttempts = 0;

  // Seletores DOM do Mines (VOCE VAI CONFIRMAR ESTES QUANDO LOGADO)
  const SELECTORS = {
    grid: '[data-testid="mines-grid"], .mines-game-grid, [class*="MinesGame"]',
    tile: '[data-testid="mine-tile"], .mine-tile, [class*="Tile"]',
    minesCount: '[data-testid="mines-count"], .mines-count-selector input',
    multiplier: '[data-testid="multiplier"], .multiplier-display',
    betAmount: '[data-testid="bet-amount"], input[name="betAmount"]',
    cashoutBtn: '[data-testid="cashout"], button:contains("Retirar")',
    gameActive: '[data-testid="game-active"], .game-in-progress',
  };

  function connectWebSocket() {
    socket = new WebSocket(WS_URL);

    socket.onopen = () => {
      console.log("[MinesAnalyzer] Conectado ao servidor");
      reconnectAttempts = 0;
      startObserver();
    };

    socket.onclose = () => {
      console.log("[MinesAnalyzer] Desconectado, reconectando...");
      if (reconnectAttempts < 5) {
        reconnectAttempts++;
        setTimeout(connectWebSocket, 2000 * reconnectAttempts);
      }
    };

    socket.onerror = (err) => console.error("[MinesAnalyzer] Erro:", err);
  }

  function extractGridState() {
    const grid = document.querySelector(SELECTORS.grid);
    if (!grid) return null;

    const tiles = grid.querySelectorAll(SELECTORS.tile);
    const state = {
      timestamp: Date.now(),
      tiles: [],
      minesCount: parseInt(
        document.querySelector(SELECTORS.minesCount)?.value || "3"
      ),
      multiplier: parseFloat(
        document.querySelector(SELECTORS.multiplier)?.textContent || "1"
      ),
      betAmount: parseFloat(
        document.querySelector(SELECTORS.betAmount)?.value || "0"
      ),
      isActive: !!document.querySelector(SELECTORS.gameActive),
      domSnapshot: grid.outerHTML, // Para espelhamento completo
    };

    tiles.forEach((tile, index) => {
      const classes = tile.className;
      const dataAttrs = { ...tile.dataset };

      state.tiles.push({
        index,
        row: Math.floor(index / 5),
        col: index % 5,
        isRevealed:
          classes.includes("revealed") ||
          classes.includes("open") ||
          dataAttrs.revealed === "true",
        isGem:
          classes.includes("gem") ||
          classes.includes("diamond") ||
          tile.querySelector('svg[class*="gem"]'),
        isMine:
          classes.includes("mine") ||
          classes.includes("bomb") ||
          tile.querySelector('svg[class*="mine"]'),
        isClickable:
          !tile.disabled && tile.getAttribute("aria-disabled") !== "true",
      });
    });

    return state;
  }

  function sendState(state) {
    if (socket && socket.readyState === WebSocket.OPEN && state) {
      socket.send(
        JSON.stringify({
          type: "GAME_STATE_UPDATE",
          payload: state,
        })
      );
    }
  }

  function startObserver() {
    // Observer para mudancas no grid (READ-ONLY, nao modifica nada)
    const observer = new MutationObserver((mutations) => {
      // Debounce para nao enviar muitas mensagens
      clearTimeout(window._minesDebounce);
      window._minesDebounce = setTimeout(() => {
        const state = extractGridState();
        sendState(state);
      }, 100);
    });

    // Observa o body esperando o grid carregar
    const waitForGrid = setInterval(() => {
      const grid = document.querySelector(SELECTORS.grid);
      if (grid) {
        clearInterval(waitForGrid);
        observer.observe(grid, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class", "data-revealed", "disabled"],
        });
        console.log("[MinesAnalyzer] Observando grid");
        sendState(extractGridState()); // Estado inicial
      }
    }, 500);
  }

  // Inicializa
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", connectWebSocket);
  } else {
    connectWebSocket();
  }
})();
```

---

## Fase 4: Laravel Reverb WebSocket

### 4.1 Configuracao Reverb

```php
// config/reverb.php - ja instalado via php artisan reverb:install
// Ajustar apenas a porta se necessario

// routes/channels.php
Broadcast::channel('mines.dashboard.{userId}', function ($user, $userId) {
    return (int) $user->id === (int) $userId;
});

Broadcast::channel('mines.global', function () {
    return true; // Canal publico para teste
});
```

### 4.2 Controller para receber dados da Extension

```php
// app/Http/Controllers/Mines/WebSocketController.php
declare(strict_types=1);

namespace App\Http\Controllers\Mines;

use App\Domain\Mines\Events\GameStateUpdated;
use App\Domain\Mines\Services\ProbabilityEngine;
use App\Domain\Mines\Services\MonteCarloSimulator;
use App\Domain\Mines\ValueObjects\GridState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class WebSocketController
{
    public function __construct(
        private readonly ProbabilityEngine $probabilityEngine,
        private readonly MonteCarloSimulator $simulator,
    ) {}

    public function receiveState(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tiles' => 'required|array',
            'minesCount' => 'required|integer|min:1|max:24',
            'multiplier' => 'required|numeric',
            'betAmount' => 'required|numeric',
            'isActive' => 'required|boolean',
            'domSnapshot' => 'required|string',
        ]);

        $gridState = GridState::fromArray($data);

        // Calculos matematicos
        $probability = $this->probabilityEngine->calculateNextMoveProbability(
            $gridState->minesCount,
            $gridState->gemsFound
        );

        $cumulativeRisk = $this->probabilityEngine->calculateCumulativeRisk($gridState);
        $riskDerivative = $this->probabilityEngine->calculateRiskDerivative($gridState);
        $expectedUtility = $this->probabilityEngine->calculateExpectedUtility(
            $gridState,
            $data['betAmount'],
            $data['multiplier']
        );
        $kellyBet = $this->probabilityEngine->kellyOptimalBet(
            $data['multiplier'],
            $probability->value
        );

        // Broadcast para o dashboard
        broadcast(new GameStateUpdated([
            'gridState' => $gridState->toArray(),
            'domSnapshot' => $data['domSnapshot'],
            'analysis' => [
                'nextMoveProbability' => $probability->toArray(),
                'cumulativeRisk' => $cumulativeRisk,
                'riskDerivative' => $riskDerivative,
                'expectedUtility' => $expectedUtility,
                'kellyOptimalBet' => $kellyBet,
                'recommendation' => $this->generateRecommendation($probability->value, $expectedUtility),
            ],
        ]))->toOthers();

        return response()->json(['status' => 'processed']);
    }

    private function generateRecommendation(float $probability, float $expectedUtility): array
    {
        $action = match(true) {
            $probability > 0.85 && $expectedUtility > 0 => 'CONTINUAR',
            $probability > 0.70 && $expectedUtility > 0 => 'CONSIDERAR',
            $probability > 0.50 => 'RISCO_MEDIO',
            default => 'PARAR_RETIRAR',
        };

        return [
            'action' => $action,
            'confidence' => min($probability, abs($expectedUtility)),
            'message' => $this->getRecommendationMessage($action),
        ];
    }

    private function getRecommendationMessage(string $action): string
    {
        return match($action) {
            'CONTINUAR' => 'Probabilidade favoravel. Pode continuar.',
            'CONSIDERAR' => 'Risco aceitavel, mas considere retirar.',
            'RISCO_MEDIO' => 'Risco elevado. Retirar e recomendado.',
            'PARAR_RETIRAR' => 'PARE! Probabilidade desfavoravel.',
        };
    }
}
```

---

## Fase 5: Dashboard Vue 3 / Inertia

### 5.1 Pagina Principal

```vue
<!-- resources/js/Pages/Mines/Dashboard.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useMinesWebSocket } from "@/Composables/useMinesWebSocket";
import { useSimulation } from "@/Composables/useSimulation";
import GridClone from "@/Components/Mines/GridClone.vue";
import ProbabilityOverlay from "@/Components/Mines/ProbabilityOverlay.vue";
import SimulationPanel from "@/Components/Mines/SimulationPanel.vue";
import RiskGauge from "@/Components/Mines/RiskGauge.vue";

const { gridState, analysis, domSnapshot, isConnected, connect, disconnect } =
  useMinesWebSocket();
const { simulationResults, runSimulation, isSimulating } = useSimulation();

const dryRunMode = ref(false);
const virtualMoves = ref<number[]>([]);

const overallRisk = computed(() => {
  if (!analysis.value) return 0;
  return Math.min(100, analysis.value.cumulativeRisk * 100);
});

const probabilityColor = computed(() => {
  const prob = analysis.value?.nextMoveProbability?.value || 0;
  if (prob > 0.8) return "text-green-400";
  if (prob > 0.6) return "text-yellow-400";
  return "text-red-400";
});

function handleVirtualClick(tileIndex: number) {
  if (!dryRunMode.value) return;

  if (virtualMoves.value.includes(tileIndex)) {
    virtualMoves.value = virtualMoves.value.filter((i) => i !== tileIndex);
  } else {
    virtualMoves.value.push(tileIndex);
  }

  // Roda simulacao Monte Carlo para os movimentos virtuais
  runSimulation(gridState.value?.minesCount || 3, virtualMoves.value);
}

onMounted(() => connect());
onUnmounted(() => disconnect());
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"
  >
    <header class="border-b border-slate-800 px-6 py-4">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-white tracking-tight">
          Mines Probability Analyzer
        </h1>
        <div class="flex items-center gap-4">
          <span
            :class="isConnected ? 'text-green-400' : 'text-red-400'"
            class="text-sm"
          >
            {{ isConnected ? "Conectado" : "Desconectado" }}
          </span>
          <button
            @click="dryRunMode = !dryRunMode"
            :class="dryRunMode ? 'bg-yellow-600' : 'bg-slate-700'"
            class="px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors"
          >
            {{ dryRunMode ? "Modo Simulacao ATIVO" : "Ativar Simulacao" }}
          </button>
        </div>
      </div>
    </header>

    <main class="p-6 grid grid-cols-12 gap-6">
      <!-- Grid Espelhado -->
      <section class="col-span-5">
        <div class="bg-slate-800/50 rounded-2xl p-6 border border-slate-700">
          <h2 class="text-lg font-semibold text-white mb-4">
            Grid em Tempo Real
          </h2>
          <GridClone
            :dom-snapshot="domSnapshot"
            :virtual-moves="virtualMoves"
            :dry-run-mode="dryRunMode"
            @tile-click="handleVirtualClick"
          />
        </div>
      </section>

      <!-- Painel de Probabilidades -->
      <section class="col-span-4">
        <div
          class="bg-slate-800/50 rounded-2xl p-6 border border-slate-700 space-y-6"
        >
          <ProbabilityOverlay
            :analysis="analysis"
            :probability-color="probabilityColor"
          />

          <RiskGauge :risk-percentage="overallRisk" />

          <!-- Recomendacao -->
          <div
            v-if="analysis?.recommendation"
            :class="{
              'bg-green-900/30 border-green-500':
                analysis.recommendation.action === 'CONTINUAR',
              'bg-yellow-900/30 border-yellow-500':
                analysis.recommendation.action === 'CONSIDERAR',
              'bg-red-900/30 border-red-500': [
                'RISCO_MEDIO',
                'PARAR_RETIRAR',
              ].includes(analysis.recommendation.action),
            }"
            class="p-4 rounded-xl border-2"
          >
            <p class="text-white font-bold text-lg">
              {{ analysis.recommendation.action }}
            </p>
            <p class="text-slate-300 text-sm">
              {{ analysis.recommendation.message }}
            </p>
          </div>
        </div>
      </section>

      <!-- Painel de Simulacao -->
      <section class="col-span-3">
        <SimulationPanel
          :results="simulationResults"
          :is-simulating="isSimulating"
          :virtual-moves="virtualMoves"
        />
      </section>
    </main>
  </div>
</template>
```

### 5.2 Composable WebSocket

```typescript
// resources/js/Composables/useMinesWebSocket.ts
import { ref, onUnmounted } from "vue";
import Echo from "laravel-echo";
import Pusher from "pusher-js";

export function useMinesWebSocket() {
  const gridState = ref<GridState | null>(null);
  const analysis = ref<Analysis | null>(null);
  const domSnapshot = ref<string>("");
  const isConnected = ref(false);

  let echo: Echo | null = null;

  function connect() {
    // @ts-ignore
    window.Pusher = Pusher;

    echo = new Echo({
      broadcaster: "reverb",
      key: import.meta.env.VITE_REVERB_APP_KEY,
      wsHost: import.meta.env.VITE_REVERB_HOST,
      wsPort: import.meta.env.VITE_REVERB_PORT ?? 8080,
      wssPort: import.meta.env.VITE_REVERB_PORT ?? 443,
      forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? "https") === "https",
      enabledTransports: ["ws", "wss"],
    });

    echo.channel("mines.global").listen("GameStateUpdated", (event: any) => {
      gridState.value = event.gridState;
      analysis.value = event.analysis;
      domSnapshot.value = event.domSnapshot;
    });

    echo.connector.pusher.connection.bind("connected", () => {
      isConnected.value = true;
    });

    echo.connector.pusher.connection.bind("disconnected", () => {
      isConnected.value = false;
    });
  }

  function disconnect() {
    echo?.disconnect();
    isConnected.value = false;
  }

  onUnmounted(() => disconnect());

  return { gridState, analysis, domSnapshot, isConnected, connect, disconnect };
}

interface GridState {
  tiles: Tile[];
  minesCount: number;
  multiplier: number;
  betAmount: number;
  isActive: boolean;
  gemsFound: number;
}

interface Tile {
  index: number;
  row: number;
  col: number;
  isRevealed: boolean;
  isGem: boolean;
  isMine: boolean;
  isClickable: boolean;
}

interface Analysis {
  nextMoveProbability: {
    value: number;
    confidence: { lower: number; upper: number };
  };
  cumulativeRisk: number;
  riskDerivative: number;
  expectedUtility: number;
  kellyOptimalBet: number;
  recommendation: {
    action: string;
    confidence: number;
    message: string;
  };
}
```

---

## Fase 6: Mapeamento de Seletores (Tarefa Manual)

Quando voce estiver logado na Stake, execute este codigo no Console do DevTools para descobrir os seletores exatos:

```javascript
// Cole isso no Console do navegador na pagina do Mines
(function () {
  console.log("=== MINES DOM INSPECTOR ===");

  // Procura por grids
  const grids = document.querySelectorAll(
    '[class*="grid"], [class*="Grid"], [class*="mines"], [class*="Mines"]'
  );
  console.log("Possiveis grids:", grids);

  // Procura por tiles
  const tiles = document.querySelectorAll(
    '[class*="tile"], [class*="Tile"], [class*="cell"], [class*="Cell"]'
  );
  console.log("Possiveis tiles:", tiles);

  // Procura por inputs de configuracao
  const inputs = document.querySelectorAll(
    'input[type="number"], input[type="text"]'
  );
  console.log("Inputs encontrados:", inputs);

  // Log das classes do body para contexto
  const allClasses = new Set();
  document.querySelectorAll("*").forEach((el) => {
    el.classList.forEach((c) => {
      if (
        c.toLowerCase().includes("mine") ||
        c.toLowerCase().includes("game") ||
        c.toLowerCase().includes("tile")
      ) {
        allClasses.add(c);
      }
    });
  });
  console.log("Classes relevantes:", [...allClasses]);
})();
```

---

## Comandos para Iniciar o Projeto

```bash
# 1. Criar projeto
composer create-project laravel/laravel mines-analyzer
cd mines-analyzer

# 2. Instalar dependencias
composer require laravel/reverb inertiajs/inertia-laravel
npm install @inertiajs/vue3 vue@3 @vitejs/plugin-vue laravel-echo pusher-js

# 3. Configurar Reverb
php artisan reverb:install
php artisan migrate

# 4. Iniciar servidores (em terminais separados)
php artisan serve
php artisan reverb:start
npm run dev
```
