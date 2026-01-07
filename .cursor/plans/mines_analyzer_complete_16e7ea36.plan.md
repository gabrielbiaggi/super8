---
name: Mines Analyzer Complete
overview: Sistema completo de analise probabilistica para Mines da Stake com extensao multi-navegador (Chrome, Brave, Comet Perplexity, Firefox), backend Laravel 11 com Reverb WebSocket, PostgreSQL, integracao Perplexity API para analise avancada, e dashboard Vue 3/Inertia com motor matematico baseado em Calculo Numerico completo.
todos:
  - id: create-laravel
    content: Criar projeto Laravel 11 + Inertia + Vue 3 + Tailwind
    status: pending
  - id: setup-env
    content: Configurar .env com PostgreSQL, Reverb, Perplexity API
    status: pending
  - id: create-migrations
    content: Criar migrations para game_sessions, game_moves, analysis_results
    status: pending
    dependencies:
      - create-laravel
  - id: math-engine-basic
    content: Implementar ProbabilityEngine e MonteCarloSimulator
    status: pending
    dependencies:
      - create-laravel
  - id: math-engine-advanced
    content: Implementar NumericalCalculus (derivadas, integrais, Taylor)
    status: pending
    dependencies:
      - math-engine-basic
  - id: perplexity-service
    content: Criar PerplexityService para analise AI em tempo real
    status: pending
    dependencies:
      - setup-env
  - id: browser-extension
    content: Criar extensao Chrome/Brave/Comet/Firefox com content script
    status: pending
    dependencies:
      - create-laravel
  - id: reverb-websocket
    content: Configurar Laravel Reverb e ponte Extension-Dashboard
    status: pending
    dependencies:
      - setup-env
  - id: dashboard-vue
    content: Criar dashboard Vue 3 com GridClone e overlays matematicos
    status: pending
    dependencies:
      - reverb-websocket
      - math-engine-advanced
  - id: ai-panel
    content: Integrar painel de insights AI do Perplexity no dashboard
    status: pending
    dependencies:
      - perplexity-service
      - dashboard-vue
  - id: dom-mapping
    content: Mapear seletores DOM exatos da Stake quando tiver acesso
    status: pending
    dependencies:
      - browser-extension
  - id: integration-test
    content: "Testar fluxo completo: Extension -> Reverb -> Dashboard -> AI"
    status: pending
    dependencies:
      - ai-panel
      - dom-mapping
---

# Mines Probability Analyzer v2.0 - Plano Completo

## Arquitetura do Sistema

```mermaid
flowchart TB
    subgraph Browsers [Navegadores Suportados]
        Chrome[Chrome]
        Brave[Brave]
        Comet[Comet Perplexity]
        Firefox[Firefox]
    end
    
    subgraph ExtLayer [Browser Extension]
        ContentScript[Content Script]
        ServiceWorker[Service Worker]
    end
    
    subgraph Backend [Laravel 11 Backend]
        Reverb[Laravel Reverb WS]
        PerplexityService[Perplexity AI Service]
        MathEngine[Math Engine Advanced]
        PostgresDB[(PostgreSQL)]
    end
    
    subgraph Dashboard [Vue 3 Dashboard]
        DOMClone[DOM Mirror]
        AIAnalysis[AI Analysis Panel]
        MathOverlay[Math Overlay]
        SimEngine[Monte Carlo Sim]
    end
    
    Browsers --> ExtLayer
    ContentScript -->|WebSocket| Reverb
    Reverb --> MathEngine
    MathEngine --> PerplexityService
    MathEngine --> PostgresDB
    Reverb -->|Broadcast| Dashboard
    PerplexityService -->|AI Insights| Dashboard
```

---

## Fase 1: Setup Inicial do Projeto

### 1.1 Comandos de Criacao

```bash
# Criar projeto Laravel 11
composer create-project laravel/laravel mines-analyzer
cd mines-analyzer

# Instalar dependencias backend
composer require laravel/reverb inertiajs/inertia-laravel
composer require guzzlehttp/guzzle  # Para Perplexity API

# Instalar dependencias frontend
npm install @inertiajs/vue3 vue@3 @vitejs/plugin-vue
npm install laravel-echo pusher-js
npm install -D tailwindcss postcss autoprefixer
npm install chart.js vue-chartjs  # Para graficos de probabilidade
npm install mathjs  # Biblioteca matematica avancada

# Configurar Inertia
php artisan inertia:middleware

# Configurar Reverb
php artisan reverb:install

# Configurar Tailwind
npx tailwindcss init -p
```



### 1.2 Estrutura de Pastas Completa

```javascript
mines-analyzer/
├── app/
│   ├── Domain/
│   │   └── Mines/
│   │       ├── Services/
│   │       │   ├── ProbabilityEngine.php
│   │       │   ├── MonteCarloSimulator.php
│   │       │   ├── NumericalCalculus.php      # Calculo Numerico Avancado
│   │       │   ├── StochasticAnalyzer.php     # Processos Estocasticos
│   │       │   └── PerplexityAnalyzer.php     # Integracao AI
│   │       ├── ValueObjects/
│   │       │   ├── GridState.php
│   │       │   ├── Probability.php
│   │       │   ├── RiskMetrics.php
│   │       │   └── DerivativeResult.php
│   │       ├── Events/
│   │       │   └── GameStateUpdated.php
│   │       └── Models/
│   │           ├── GameSession.php            # Historico de sessoes
│   │           ├── GameMove.php               # Movimentos registrados
│   │           └── AnalysisResult.php         # Resultados de analise
│   ├── Http/Controllers/Mines/
│   │   ├── DashboardController.php
│   │   ├── WebSocketController.php
│   │   └── AnalysisController.php
│   └── Services/
│       └── PerplexityService.php              # Cliente API Perplexity
├── database/
│   └── migrations/
│       ├── create_game_sessions_table.php
│       ├── create_game_moves_table.php
│       └── create_analysis_results_table.php
├── resources/js/
│   ├── Pages/Mines/
│   │   └── Dashboard.vue
│   ├── Components/Mines/
│   │   ├── GridClone.vue
│   │   ├── ProbabilityOverlay.vue
│   │   ├── SimulationPanel.vue
│   │   ├── RiskGauge.vue
│   │   ├── AIInsightsPanel.vue               # Painel Perplexity
│   │   └── MathVisualization.vue             # Graficos matematicos
│   └── Composables/
│       ├── useMinesWebSocket.ts
│       ├── useProbabilityEngine.ts
│       ├── useSimulation.ts
│       └── usePerplexityAI.ts
├── browser-extension/
│   ├── src/
│   │   ├── content.js
│   │   ├── background.js
│   │   └── popup/
│   ├── manifest-chrome.json                   # Chrome, Brave, Comet
│   ├── manifest-firefox.json                  # Firefox
│   └── build.sh                               # Script de build
└── .env                                       # Configuracoes
```

---

## Fase 2: Configuracao do Ambiente (.env)

### 2.1 Arquivo .env Completo

```env
APP_NAME="Mines Analyzer"
APP_ENV=local
APP_KEY=base64:GERAR_COM_php_artisan_key:generate
APP_DEBUG=true
APP_TIMEZONE=America/Sao_Paulo
APP_URL=http://localhost:8000

# Configuracao para acesso externo (seu IP)
# Altere 0.0.0.0 para aceitar conexoes de qualquer IP
# Ou use seu IP especifico: 192.168.x.x
APP_HOST=0.0.0.0
APP_PORT=8000

# PostgreSQL Local
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=mines_analyzer
DB_USERNAME=postgres
DB_PASSWORD=sua_senha_postgres

# Laravel Reverb WebSocket
REVERB_APP_ID=mines-analyzer
REVERB_APP_KEY=mines-local-key
REVERB_APP_SECRET=mines-local-secret
REVERB_HOST=0.0.0.0
REVERB_PORT=8080
REVERB_SCHEME=http

# Frontend Reverb (Vite)
VITE_REVERB_APP_KEY="${REVERB_APP_KEY}"
VITE_REVERB_HOST="${APP_HOST}"
VITE_REVERB_PORT="${REVERB_PORT}"
VITE_REVERB_SCHEME="${REVERB_SCHEME}"

# Perplexity AI API
PERPLEXITY_API_KEY=pplx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
PERPLEXITY_MODEL=llama-3.1-sonar-huge-128k-online
PERPLEXITY_BASE_URL=https://api.perplexity.ai

# Broadcasting
BROADCAST_CONNECTION=reverb

# Cache e Session
CACHE_STORE=file
SESSION_DRIVER=file
QUEUE_CONNECTION=sync

# Logging
LOG_CHANNEL=stack
LOG_LEVEL=debug
```



### 2.2 Para Acessar de Outros Dispositivos na Rede

```bash
# Iniciar Laravel aceitando conexoes externas
php artisan serve --host=0.0.0.0 --port=8000

# Iniciar Reverb aceitando conexoes externas
php artisan reverb:start --host=0.0.0.0 --port=8080

# Seu dashboard ficara acessivel em:
# http://SEU_IP_LOCAL:8000/mines/dashboard
# Exemplo: http://192.168.1.100:8000/mines/dashboard
```

---

## Fase 3: Banco de Dados PostgreSQL

### 3.1 Migration: Game Sessions

```php
// database/migrations/2026_01_07_000001_create_game_sessions_table.php
<?php
declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_sessions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->integer('mines_count');
            $table->decimal('initial_bet', 18, 8);
            $table->decimal('final_multiplier', 10, 4)->nullable();
            $table->decimal('profit_loss', 18, 8)->nullable();
            $table->enum('result', ['win', 'loss', 'cashout', 'active'])->default('active');
            $table->integer('gems_revealed')->default(0);
            $table->json('final_grid_state')->nullable();
            $table->timestamp('started_at');
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
            
            $table->index(['result', 'mines_count']);
            $table->index('started_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_sessions');
    }
};
```



### 3.2 Migration: Game Moves

```php
// database/migrations/2026_01_07_000002_create_game_moves_table.php
<?php
declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_moves', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('session_id');
            $table->integer('move_number');
            $table->integer('tile_index'); // 0-24
            $table->integer('tile_row');   // 0-4
            $table->integer('tile_col');   // 0-4
            $table->enum('result', ['gem', 'mine']);
            $table->decimal('probability_before', 8, 6); // Probabilidade antes do clique
            $table->decimal('multiplier_at_move', 10, 4);
            $table->json('ai_recommendation')->nullable();
            $table->timestamps();
            
            $table->foreign('session_id')
                  ->references('id')
                  ->on('game_sessions')
                  ->onDelete('cascade');
            
            $table->index(['session_id', 'move_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_moves');
    }
};
```



### 3.3 Migration: Analysis Results

```php
// database/migrations/2026_01_07_000003_create_analysis_results_table.php
<?php
declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analysis_results', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('session_id')->nullable();
            $table->integer('mines_count');
            $table->integer('gems_revealed');
            
            // Metricas Matematicas
            $table->decimal('probability', 8, 6);
            $table->decimal('cumulative_risk', 8, 6);
            $table->decimal('risk_derivative', 10, 8);
            $table->decimal('expected_utility', 10, 6);
            $table->decimal('kelly_fraction', 8, 6);
            $table->decimal('sharpe_ratio', 8, 4)->nullable();
            
            // Monte Carlo
            $table->integer('monte_carlo_simulations')->nullable();
            $table->decimal('monte_carlo_win_rate', 8, 6)->nullable();
            $table->json('monte_carlo_distribution')->nullable();
            
            // Perplexity AI
            $table->text('ai_analysis')->nullable();
            $table->json('ai_insights')->nullable();
            
            $table->timestamps();
            
            $table->foreign('session_id')
                  ->references('id')
                  ->on('game_sessions')
                  ->onDelete('set null');
            
            $table->index(['mines_count', 'gems_revealed']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_results');
    }
};
```

---

## Fase 4: Motor Matematico Avancado (Calculo Numerico Completo)

### 4.1 NumericalCalculus Service

```php
// app/Domain/Mines/Services/NumericalCalculus.php
<?php
declare(strict_types=1);

namespace App\Domain\Mines\Services;

use App\Domain\Mines\ValueObjects\DerivativeResult;

/**
    * Implementacao de Calculo Numerico Avancado
    * Baseado em Calculo 1-4: Limites, Derivadas, Integrais, Series
 */
final class NumericalCalculus
{
    private const EPSILON = 1e-10;
    private const MAX_ITERATIONS = 1000;

    /**
                    * LIMITES - Calculo do limite da funcao de risco quando G -> N-M
                    * lim(G->max) P(G) onde P = (N-M-G)/(N-G)
     */
    public function calculateRiskLimit(int $totalTiles, int $mines, int $gemsTarget): float
    {
        $h = 0.0001;
        $values = [];
        
        // Aproximacao do limite pela esquerda
        for ($i = 5; $i >= 1; $i--) {
            $g = $gemsTarget - ($i * $h);
            $values[] = $this->probabilityFunction($totalTiles, $mines, $g);
        }
        
        // Extrapolacao de Richardson para maior precisao
        return $this->richardsonExtrapolation($values);
    }

    /**
                    * DERIVADA PRIMEIRA - Taxa de variacao do risco
                    * Usando diferenciacao central de 5 pontos (erro O(h^4))
                    * f'(x) = [-f(x+2h) + 8f(x+h) - 8f(x-h) + f(x-2h)] / 12h
     */
    public function calculateFirstDerivative(int $mines, float $gems): DerivativeResult
    {
        $h = 0.001;
        $n = 25;
        
        $f = fn($g) => $this->probabilityFunction($n, $mines, $g);
        
        $derivative = (
            -$f($gems + 2*$h) + 
            8*$f($gems + $h) - 
            8*$f($gems - $h) + 
            $f($gems - 2*$h)
        ) / (12 * $h);
        
        // Erro estimado
        $error = abs($h**4 * $this->fifthDerivativeApprox($mines, $gems) / 30);
        
        return new DerivativeResult(
            value: $derivative,
            error: $error,
            interpretation: $derivative < 0 ? 'RISCO_AUMENTANDO' : 'RISCO_ESTAVEL'
        );
    }

    /**
                    * DERIVADA SEGUNDA - Aceleracao do risco (concavidade)
                    * f''(x) = [-f(x+2h) + 16f(x+h) - 30f(x) + 16f(x-h) - f(x-2h)] / 12h^2
     */
    public function calculateSecondDerivative(int $mines, float $gems): DerivativeResult
    {
        $h = 0.01;
        $n = 25;
        
        $f = fn($g) => $this->probabilityFunction($n, $mines, $g);
        
        $derivative = (
            -$f($gems + 2*$h) + 
            16*$f($gems + $h) - 
            30*$f($gems) + 
            16*$f($gems - $h) - 
            $f($gems - 2*$h)
        ) / (12 * $h * $h);
        
        $concavity = $derivative < 0 ? 'CONCAVA_BAIXO_RISCO_ACELERA' : 'CONCAVA_CIMA_RISCO_DESACELERA';
        
        return new DerivativeResult(
            value: $derivative,
            error: abs($h**4),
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
                    * f(x+h) ≈ f(x) + f'(x)h + f''(x)h^2/2! + f'''(x)h^3/3! + ...
     */
    public function taylorPrediction(int $mines, int $currentGems, int $movesAhead): array
    {
        $predictions = [];
        $x = (float) $currentGems;
        
        $f0 = $this->probabilityFunction(25, $mines, $x);
        $f1 = $this->calculateFirstDerivative($mines, $x)->value;
        $f2 = $this->calculateSecondDerivative($mines, $x)->value;
        $f3 = $this->thirdDerivativeApprox($mines, $x);
        
        for ($h = 1; $h <= $movesAhead; $h++) {
            $taylor = $f0 
                                                                + $f1 * $h 
                                                                + ($f2 * $h * $h) / 2 
                                                                + ($f3 * $h * $h * $h) / 6;
            
            $predictions[] = [
                'move' => $currentGems + $h,
                'predicted_probability' => max(0, min(1, $taylor)),
                'confidence' => 1 - (0.1 * $h), // Confianca diminui com distancia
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
        $learningRate = 0.01;
        $gems = 0.0;
        $maxGems = 25 - $mines;
        
        $history = [];
        
        for ($iter = 0; $iter < self::MAX_ITERATIONS; $iter++) {
            $ev = $this->expectedValueFunction($mines, $gems, $initialBet);
            $gradient = $this->evGradient($mines, $gems, $initialBet);
            
            $history[] = ['gems' => $gems, 'ev' => $ev];
            
            // Criterio de parada
            if (abs($gradient) < self::EPSILON || $gems >= $maxGems - 1) {
                break;
            }
            
            $gems = min($maxGems - 1, max(0, $gems + $learningRate * $gradient));
        }
        
        // Encontra o maximo
        $optimal = collect($history)->sortByDesc('ev')->first();
        
        return [
            'optimal_gems' => (int) round($optimal['gems']),
            'expected_value' => $optimal['ev'],
            'iterations' => count($history),
        ];
    }

    /**
                    * METODO DE NEWTON-RAPHSON - Encontra raizes da funcao de risco
                    * x_{n+1} = x_n - f(x_n) / f'(x_n)
     */
    public function findRiskThreshold(int $mines, float $targetRisk): ?float
    {
        $x = 5.0; // Chute inicial
        
        for ($iter = 0; $iter < self::MAX_ITERATIONS; $iter++) {
            $fx = $this->riskFunction($mines, $x) - $targetRisk;
            $fpx = $this->riskDerivative($mines, $x);
            
            if (abs($fpx) < self::EPSILON) {
                return null; // Derivada zero
            }
            
            $xNew = $x - $fx / $fpx;
            
            if (abs($xNew - $x) < self::EPSILON) {
                return max(0, min(24 - $mines, $xNew));
            }
            
            $x = $xNew;
        }
        
        return null;
    }

    // === Funcoes Auxiliares ===
    
    private function probabilityFunction(int $n, int $m, float $g): float
    {
        if ($g >= $n - $m || $g >= $n) return 0.0;
        return ($n - $m - $g) / ($n - $g);
    }

    private function riskFunction(int $mines, float $gems): float
    {
        return 1 - $this->probabilityFunction(25, $mines, $gems);
    }

    private function riskDerivative(int $mines, float $gems): float
    {
        $h = 0.0001;
        return ($this->riskFunction($mines, $gems + $h) - $this->riskFunction($mines, $gems - $h)) / (2 * $h);
    }

    private function expectedValueFunction(int $mines, float $gems, float $bet): float
    {
        $multiplier = $this->calculateMultiplier((int) $gems, $mines);
        $prob = $this->probabilityFunction(25, $mines, $gems);
        return ($prob * $multiplier * $bet) - ((1 - $prob) * $bet);
    }

    private function evGradient(int $mines, float $gems, float $bet): float
    {
        $h = 0.001;
        return ($this->expectedValueFunction($mines, $gems + $h, $bet) 
                                                        - $this->expectedValueFunction($mines, $gems - $h, $bet)) / (2 * $h);
    }

    private function calculateMultiplier(int $gemsRevealed, int $mines): float
    {
        $houseEdge = 0.01;
        $product = 1.0;
        for ($i = 0; $i < $gemsRevealed; $i++) {
            $denominator = (25 - $i);
            if ($denominator <= 0) break;
            $product *= (25 - $mines - $i) / $denominator;
        }
        return $product > 0 ? (1 / $product) * (1 - $houseEdge) : 0;
    }

    private function richardsonExtrapolation(array $values): float
    {
        $n = count($values);
        if ($n < 2) return $values[0] ?? 0;
        return (4 * $values[$n-1] - $values[$n-2]) / 3;
    }

    private function thirdDerivativeApprox(int $mines, float $gems): float
    {
        $h = 0.01;
        $f = fn($g) => $this->probabilityFunction(25, $mines, $g);
        return ($f($gems + 2*$h) - 2*$f($gems + $h) + 2*$f($gems - $h) - $f($gems - 2*$h)) / (2 * $h**3);
    }

    private function fifthDerivativeApprox(int $mines, float $gems): float
    {
        return 0.001; // Aproximacao simplificada para erro
    }
}
```



### 4.2 Perplexity AI Service

```php
// app/Services/PerplexityService.php
<?php
declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

final class PerplexityService
{
    private string $apiKey;
    private string $model;
    private string $baseUrl;

    public function __construct()
    {
        $this->apiKey = config('services.perplexity.api_key');
        $this->model = config('services.perplexity.model', 'llama-3.1-sonar-huge-128k-online');
        $this->baseUrl = config('services.perplexity.base_url', 'https://api.perplexity.ai');
    }

    /**
                    * Analisa o estado do jogo e fornece insights estrategicos
     */
    public function analyzeGameState(array $gameState, array $mathAnalysis): array
    {
        $cacheKey = "perplexity_analysis_{$gameState['minesCount']}_{$gameState['gemsFound']}";
        
        return Cache::remember($cacheKey, 60, function () use ($gameState, $mathAnalysis) {
            $prompt = $this->buildAnalysisPrompt($gameState, $mathAnalysis);
            
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$this->apiKey}",
                'Content-Type' => 'application/json',
            ])->post("{$this->baseUrl}/chat/completions", [
                'model' => $this->model,
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => 'Voce e um especialista em teoria dos jogos, probabilidade e gestao de risco. 
                                     Analise dados de jogos de cassino e forneca insights estrategicos baseados 
                                     em matematica pura. Seja direto e objetivo. Responda em portugues.'
                    ],
                    [
                        'role' => 'user',
                        'content' => $prompt
                    ]
                ],
                'temperature' => 0.1, // Baixa para respostas mais deterministicas
                'max_tokens' => 500,
            ]);

            if ($response->successful()) {
                $content = $response->json('choices.0.message.content');
                return [
                    'success' => true,
                    'analysis' => $content,
                    'model' => $this->model,
                    'cached' => false,
                ];
            }

            return [
                'success' => false,
                'error' => $response->body(),
            ];
        });
    }

    /**
                    * Busca estrategias avancadas em tempo real
     */
    public function searchOptimalStrategies(int $minesCount): array
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$this->apiKey}",
            'Content-Type' => 'application/json',
        ])->post("{$this->baseUrl}/chat/completions", [
            'model' => $this->model,
            'messages' => [
                [
                    'role' => 'system',
                    'content' => 'Voce pesquisa estrategias matematicas para jogos de probabilidade.'
                ],
                [
                    'role' => 'user',
                    'content' => "Quais sao as melhores estrategias matematicas para um jogo estilo Mines 
                                 com {$minesCount} minas em um grid 5x5? Considere:
                                                                                                                                    1. Criterio de Kelly
                                                                                                                                    2. Martingale modificado
                                                                                                                                    3. Gestao de banca progressiva
                                                                                                                                    4. Pontos otimos de cashout
                                 Seja especifico com numeros e formulas."
                ]
            ],
            'temperature' => 0.2,
        ]);

        return $response->successful() 
            ? ['strategies' => $response->json('choices.0.message.content')]
            : ['error' => 'Falha ao buscar estrategias'];
    }

    private function buildAnalysisPrompt(array $gameState, array $mathAnalysis): string
    {
        return "
        ESTADO DO JOGO MINES:
                                - Minas: {$gameState['minesCount']}
                                - Gemas reveladas: {$gameState['gemsFound']}
                                - Multiplicador atual: {$gameState['multiplier']}x
                                - Aposta: \${$gameState['betAmount']}

        ANALISE MATEMATICA:
                                - Probabilidade proxima jogada: " . number_format($mathAnalysis['probability'] * 100, 2) . "%
                                - Risco acumulado: " . number_format($mathAnalysis['cumulativeRisk'] * 100, 2) . "%
                                - Derivada do risco: {$mathAnalysis['riskDerivative']}
                                - Utilidade esperada: {$mathAnalysis['expectedUtility']}
                                - Fracao de Kelly: " . number_format($mathAnalysis['kellyFraction'] * 100, 2) . "%

        Com base nesses dados, forneca:
                                1. Recomendacao: CONTINUAR ou RETIRAR (cashout)
                                2. Justificativa matematica em 1-2 frases
                                3. Proximo ponto critico de decisao
        ";
    }
}
```

---

## Fase 5: Extensao do Navegador Multi-Plataforma

### 5.1 Manifest para Chrome/Brave/Comet (Chromium-based)

```json
{
  "manifest_version": 3,
  "name": "Mines Probability Analyzer",
  "version": "1.0.0",
  "description": "Analise probabilistica avancada para Mines",
  "permissions": [
    "activeTab",
    "storage"
  ],
  "host_permissions": [
    "*://stake.com/*",
    "*://*.stake.com/*",
    "*://stake.bet/*",
    "*://*.stake.bet/*"
  ],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": [
        "*://stake.com/*/casino/games/mines*",
        "*://*.stake.com/*/casino/games/mines*",
        "*://stake.bet/*/casino/games/mines*"
      ],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ],
  "action": {
    "default_popup": "popup/index.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```



### 5.2 Manifest para Firefox

```json
{
  "manifest_version": 2,
  "name": "Mines Probability Analyzer",
  "version": "1.0.0",
  "description": "Analise probabilistica avancada para Mines",
  "permissions": [
    "activeTab",
    "storage",
    "*://stake.com/*",
    "*://*.stake.com/*"
  ],
  "background": {
    "scripts": ["background.js"],
    "persistent": false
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
  "browser_action": {
    "default_popup": "popup/index.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png"
    }
  },
  "browser_specific_settings": {
    "gecko": {
      "id": "mines-analyzer@local",
      "strict_min_version": "109.0"
    }
  }
}
```



### 5.3 Content Script Completo

```javascript
// browser-extension/src/content.js
(function() {
  'use strict';

  // ==========================================
  // CONFIGURACAO - ALTERE PARA SEU SERVIDOR
  // ==========================================
  const CONFIG = {
    WS_URL: 'ws://localhost:8080/app/mines-analyzer',
    API_URL: 'http://localhost:8000/api/mines',
    RECONNECT_INTERVAL: 3000,
    MAX_RECONNECT_ATTEMPTS: 10,
    DEBUG: true
  };

  // Tenta carregar config salva
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get(['serverUrl', 'wsUrl'], (result) => {
      if (result.serverUrl) CONFIG.API_URL = result.serverUrl;
      if (result.wsUrl) CONFIG.WS_URL = result.wsUrl;
    });
  }

  // ==========================================
  // SELETORES DOM - MAPEAR NA STAKE REAL
  // ==========================================
  const SELECTORS = {
    // Grid principal do jogo
    grid: [
      '[data-testid="mines-grid"]',
      '.mines-game-grid',
      '[class*="MinesGame"] [class*="grid"]',
      '[class*="mines"] [class*="Grid"]',
      '.game-content [class*="grid"]'
    ].join(', '),
    
    // Tiles individuais
    tile: [
      '[data-testid="mine-tile"]',
      '.mine-tile',
      '[class*="Tile"]',
      '[class*="tile"]',
      '[class*="cell"]'
    ].join(', '),
    
    // Configuracoes do jogo
    minesSelector: 'input[name="mines"], [data-testid="mines-input"], [class*="mines"] input',
    betInput: 'input[name="betAmount"], [data-testid="bet-input"], [class*="bet"] input',
    multiplierDisplay: '[data-testid="multiplier"], [class*="multiplier"], [class*="Multiplier"]',
    cashoutButton: 'button[class*="cashout"], button:contains("Retirar"), [data-testid="cashout"]',
    
    // Estado do jogo
    gameActive: '[class*="active"], [class*="playing"], [data-game-state="active"]'
  };

  let socket = null;
  let reconnectAttempts = 0;
  let observer = null;

  // ==========================================
  // LOGGING
  // ==========================================
  const log = (...args) => {
    if (CONFIG.DEBUG) {
      console.log('[MinesAnalyzer]', ...args);
    }
  };

  // ==========================================
  // WEBSOCKET CONNECTION
  // ==========================================
  function connectWebSocket() {
    if (socket && socket.readyState === WebSocket.OPEN) {
      return;
    }

    log('Conectando ao servidor...', CONFIG.WS_URL);
    
    try {
      socket = new WebSocket(CONFIG.WS_URL);
      
      socket.onopen = () => {
        log('Conectado com sucesso!');
        reconnectAttempts = 0;
        showNotification('Conectado ao Analyzer', 'success');
        startDOMObserver();
        sendCurrentState(); // Envia estado inicial
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        log('Mensagem recebida:', data);
        handleServerMessage(data);
      };

      socket.onclose = (event) => {
        log('Conexao fechada:', event.code, event.reason);
        if (reconnectAttempts < CONFIG.MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts++;
          showNotification(`Reconectando... (${reconnectAttempts})`, 'warning');
          setTimeout(connectWebSocket, CONFIG.RECONNECT_INTERVAL * reconnectAttempts);
        } else {
          showNotification('Falha na conexao. Recarregue a pagina.', 'error');
        }
      };

      socket.onerror = (error) => {
        log('Erro WebSocket:', error);
      };
    } catch (e) {
      log('Erro ao criar WebSocket:', e);
    }
  }

  // ==========================================
  // DOM EXTRACTION
  // ==========================================
  function extractGameState() {
    const grid = document.querySelector(SELECTORS.grid);
    if (!grid) {
      log('Grid nao encontrado. Seletores:', SELECTORS.grid);
      return null;
    }

    const tiles = grid.querySelectorAll(SELECTORS.tile);
    if (tiles.length === 0) {
      log('Tiles nao encontrados');
      return null;
    }

    // Extrai configuracao de minas
    const minesInput = document.querySelector(SELECTORS.minesSelector);
    const minesCount = minesInput 
      ? parseInt(minesInput.value || minesInput.textContent || '3', 10)
      : 3;

    // Extrai valor da aposta
    const betInput = document.querySelector(SELECTORS.betInput);
    const betAmount = betInput 
      ? parseFloat(betInput.value || '0')
      : 0;

    // Extrai multiplicador
    const multiplierEl = document.querySelector(SELECTORS.multiplierDisplay);
    const multiplierText = multiplierEl?.textContent || '1.00';
    const multiplier = parseFloat(multiplierText.replace(/[^0-9.]/g, '')) || 1;

    // Verifica se jogo esta ativo
    const isActive = !!document.querySelector(SELECTORS.gameActive);

    // Mapeia estado dos tiles
    const tilesState = [];
    let gemsFound = 0;

    tiles.forEach((tile, index) => {
      const classList = tile.className.toLowerCase();
      const dataAttrs = { ...tile.dataset };
      const innerHTML = tile.innerHTML.toLowerCase();
      
      const isRevealed = classList.includes('revealed') || 
                         classList.includes('open') || 
                         classList.includes('clicked') ||
                         dataAttrs.revealed === 'true' ||
                         dataAttrs.state === 'revealed';
      
      const isGem = classList.includes('gem') || 
                    classList.includes('diamond') || 
                    classList.includes('safe') ||
                    innerHTML.includes('gem') ||
                    innerHTML.includes('diamond');
      
      const isMine = classList.includes('mine') || 
                     classList.includes('bomb') || 
                     classList.includes('exploded') ||
                     innerHTML.includes('mine') ||
                     innerHTML.includes('bomb');

      if (isRevealed && isGem) gemsFound++;

      tilesState.push({
        index,
        row: Math.floor(index / 5),
        col: index % 5,
        isRevealed,
        isGem,
        isMine,
        isClickable: !tile.disabled && !isRevealed,
        classes: tile.className,
        rect: tile.getBoundingClientRect()
      });
    });

    return {
      timestamp: Date.now(),
      url: window.location.href,
      tiles: tilesState,
      minesCount,
      gemsFound,
      multiplier,
      betAmount,
      isActive,
      domSnapshot: grid.outerHTML,
      gridRect: grid.getBoundingClientRect()
    };
  }

  // ==========================================
  // SEND STATE TO SERVER
  // ==========================================
  function sendCurrentState() {
    const state = extractGameState();
    if (!state) return;

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'GAME_STATE_UPDATE',
        payload: state
      }));
      log('Estado enviado:', state.gemsFound, 'gemas,', state.minesCount, 'minas');
    }
  }

  // ==========================================
  // DOM OBSERVER
  // ==========================================
  function startDOMObserver() {
    if (observer) {
      observer.disconnect();
    }

    const waitForGrid = setInterval(() => {
      const grid = document.querySelector(SELECTORS.grid);
      if (grid) {
        clearInterval(waitForGrid);
        
        observer = new MutationObserver((mutations) => {
          // Debounce para evitar spam
          clearTimeout(window._minesDebounce);
          window._minesDebounce = setTimeout(() => {
            sendCurrentState();
          }, 150);
        });

        observer.observe(grid, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'data-state', 'data-revealed', 'disabled', 'style']
        });

        log('Observer iniciado no grid');
        sendCurrentState();
      }
    }, 500);

    // Timeout de seguranca
    setTimeout(() => clearInterval(waitForGrid), 30000);
  }

  // ==========================================
  // HANDLE SERVER MESSAGES
  // ==========================================
  function handleServerMessage(data) {
    if (data.type === 'ANALYSIS_RESULT') {
      displayOverlay(data.payload);
    } else if (data.type === 'RECOMMENDATION') {
      showRecommendation(data.payload);
    }
  }

  // ==========================================
  // UI HELPERS
  // ==========================================
  function showNotification(message, type = 'info') {
    const colors = {
      success: '#22c55e',
      warning: '#eab308',
      error: '#ef4444',
      info: '#3b82f6'
    };

    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      background: ${colors[type]};
      color: white;
      border-radius: 8px;
      font-family: system-ui, sans-serif;
      font-size: 14px;
      font-weight: 500;
      z-index: 999999;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = `[Mines Analyzer] ${message}`;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 4000);
  }

  function displayOverlay(analysis) {
    // Remove overlay anterior
    document.querySelector('#mines-analyzer-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mines-analyzer-overlay';
    overlay.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 20px;
      width: 280px;
      background: rgba(15, 23, 42, 0.95);
      border: 1px solid rgba(59, 130, 246, 0.5);
      border-radius: 12px;
      padding: 16px;
      font-family: system-ui, sans-serif;
      color: white;
      z-index: 999998;
      backdrop-filter: blur(10px);
    `;

    const prob = (analysis.probability * 100).toFixed(1);
    const probColor = analysis.probability > 0.7 ? '#22c55e' : analysis.probability > 0.5 ? '#eab308' : '#ef4444';

    overlay.innerHTML = `
      <div style="font-weight: 600; font-size: 14px; margin-bottom: 12px; color: #60a5fa;">
        Mines Analyzer
      </div>
      <div style="display: grid; gap: 8px;">
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #94a3b8;">Probabilidade:</span>
          <span style="color: ${probColor}; font-weight: 600;">${prob}%</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #94a3b8;">Kelly:</span>
          <span style="color: #60a5fa;">${(analysis.kellyFraction * 100).toFixed(1)}%</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #94a3b8;">E.V.:</span>
          <span style="color: ${analysis.expectedUtility > 0 ? '#22c55e' : '#ef4444'};">
            ${analysis.expectedUtility.toFixed(4)}
          </span>
        </div>
        <div style="margin-top: 8px; padding: 8px; background: ${analysis.recommendation.action === 'CONTINUAR' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}; border-radius: 6px; text-align: center;">
          <strong>${analysis.recommendation.action}</strong>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
  }

  function showRecommendation(rec) {
    showNotification(`${rec.action}: ${rec.message}`, rec.action === 'CONTINUAR' ? 'success' : 'warning');
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================
  function init() {
    log('Inicializando Mines Analyzer...');
    
    // Injeta CSS para animacoes
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);

    // Conecta ao servidor
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', connectWebSocket);
    } else {
      connectWebSocket();
    }
  }

  init();
})();
```

---

## Fase 6: Instalacao da Extensao nos Navegadores

### 6.1 Chrome / Brave / Comet Perplexity (Chromium-based)

```bash
# 1. Abra o navegador e va para:
#    Chrome: chrome://extensions
#    Brave: brave://extensions
#    Comet: [menu] > Extensions

# 2. Ative o "Modo do desenvolvedor" (canto superior direito)

# 3. Clique em "Carregar sem compactacao" ou "Load unpacked"

# 4. Selecione a pasta: mines-analyzer/browser-extension/

# 5. A extensao aparecera na lista. Clique no icone de pin para fixar na barra.
```



### 6.2 Firefox

```bash
# 1. Abra Firefox e va para: about:debugging

# 2. Clique em "This Firefox" no menu lateral

# 3. Clique em "Load Temporary Add-on..."

# 4. Navegue ate: mines-analyzer/browser-extension/manifest-firefox.json

# 5. Selecione o arquivo manifest-firefox.json

# NOTA: No Firefox, extensoes temporarias sao removidas ao fechar o navegador.
# Para instalacao permanente, e necessario assinar a extensao no Mozilla Add-ons.
```



### 6.3 Script de Build da Extensao

```bash
#!/bin/bash
# browser-extension/build.sh

echo "=== Building Mines Analyzer Extension ==="

# Cria pasta de distribuicao
mkdir -p dist/chrome dist/firefox

# Chrome/Brave/Comet build
echo "Building Chrome/Brave/Comet version..."
cp manifest-chrome.json dist/chrome/manifest.json
cp -r src/* dist/chrome/
cp -r icons dist/chrome/
cp -r popup dist/chrome/

# Firefox build
echo "Building Firefox version..."
cp manifest-firefox.json dist/firefox/manifest.json
cp -r src/* dist/firefox/
cp -r icons dist/firefox/
cp -r popup dist/firefox/

# Cria ZIPs para distribuicao
cd dist
zip -r mines-analyzer-chrome.zip chrome/
zip -r mines-analyzer-firefox.zip firefox/

echo "=== Build complete ==="
echo "Chrome/Brave/Comet: dist/mines-analyzer-chrome.zip"
echo "Firefox: dist/mines-analyzer-firefox.zip"
```

---

## Fase 7: Dashboard Completo

### 7.1 Rota e Controller

```php
// routes/web.php
use App\Http\Controllers\Mines\DashboardController;

Route::prefix('mines')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('mines.dashboard');
});

// routes/api.php
use App\Http\Controllers\Mines\WebSocketController;
use App\Http\Controllers\Mines\AnalysisController;

Route::prefix('mines')->group(function () {
    Route::post('/state', [WebSocketController::class, 'receiveState']);
    Route::post('/simulate', [AnalysisController::class, 'simulate']);
    Route::get('/history', [AnalysisController::class, 'history']);
});
```



### 7.2 Dashboard Controller

```php
// app/Http/Controllers/Mines/DashboardController.php
<?php
declare(strict_types=1);

namespace App\Http\Controllers\Mines;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

final class DashboardController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Mines/Dashboard', [
            'config' => [
                'wsHost' => config('reverb.servers.reverb.host'),
                'wsPort' => config('reverb.servers.reverb.port'),
                'appKey' => config('reverb.apps.0.key'),
            ],
        ]);
    }
}
```

---

## Comandos Finais para Executar

```bash
# Terminal 1: Laravel
cd mines-analyzer
php artisan serve --host=0.0.0.0 --port=8000

# Terminal 2: Reverb WebSocket
php artisan reverb:start --host=0.0.0.0 --port=8080

# Terminal 3: Vite (Frontend)
npm run dev

# Terminal 4: Queue (se usar jobs)
php artisan queue:work

# Acessar Dashboard:
# Local: http://localhost:8000/mines/dashboard
# Rede: http://SEU_IP:8000/mines/dashboard
```

---

## Resumo de Acesso

| Recurso | URL ||---------|-----|| Dashboard | http://localhost:8000/mines/dashboard || API | http://localhost:8000/api/mines/* || WebSocket | ws://localhost:8080 || Extensao Config | Popup da extensao no navegador |---

## Proximos Passos Apos Aprovacao

1. Criar projeto Laravel do zero
2. Configurar .env com PostgreSQL e Perplexity API
3. Criar migrations e rodar migrate
4. Implementar motor matematico completo
5. Criar extensao e testar instalacao local
6. Implementar dashboard Vue 3