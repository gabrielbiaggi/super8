<?php
declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

final class PerplexityService
{
    private string $apiKey;
    private string $model;
    private string $baseUrl;

    public function __construct()
    {
        $this->apiKey = config('services.perplexity.api_key', '');
        $this->model = config('services.perplexity.model', 'llama-3.1-sonar-huge-128k-online');
        $this->baseUrl = config('services.perplexity.base_url', 'https://api.perplexity.ai');
    }

    /**
     * Analisa o estado do jogo e fornece insights estrategicos
     */
    public function analyzeGameState(array $gameState, array $mathAnalysis): array
    {
        // Cache por estado para economizar tokens e tempo
        // A chave inclui: Minas, Gemas encontradas (estado basico)
        // Resultados matematicos podem variar levemente, mas a "recomendacao estrategica" macro deve ser estavel para o mesmo estado
        $cacheKey = "perplexity_analysis_v2_{$gameState['minesCount']}_{$gameState['gemsFound']}";
        
        return Cache::remember($cacheKey, 60, function () use ($gameState, $mathAnalysis) {
            $prompt = $this->buildAnalysisPrompt($gameState, $mathAnalysis);
            
            try {
                $response = Http::withHeaders([
                    'Authorization' => "Bearer {$this->apiKey}",
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json',
                ])->timeout(15)->post("{$this->baseUrl}/chat/completions", [
                    'model' => $this->model,
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'Voce e o Super8, um assistente AI especialista em teoria dos jogos, probabilidade e gestao de risco de cassino. 
                                         Seu objetivo e maximizar a utilidade esperada do usuario e proteger seu capital.
                                         Analise os dados matematicos fornecidos friamente.
                                         Se a probabilidade for baixa, ordene a retirada imediata.
                                         Se a probabilidade for alta, sugira cautela ou continuacao.
                                         Seja EXTREMAMENTE conciso. Maximo 2 frases.'
                        ],
                        [
                            'role' => 'user',
                            'content' => $prompt
                        ]
                    ],
                    'temperature' => 0.2, // Baixa para respostas mais deterministicas e serias
                    'max_tokens' => 250,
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

                Log::error('Perplexity AI Error', ['status' => $response->status(), 'body' => $response->body()]);
                
                return [
                    'success' => false,
                    'error' => 'AI Service Unavailable',
                ];
            } catch (\Exception $e) {
                Log::error('Perplexity AI Exception', ['message' => $e->getMessage()]);
                return [
                    'success' => false,
                    'error' => 'AI Connection Error',
                ];
            }
        });
    }

    private function buildAnalysisPrompt(array $gameState, array $mathAnalysis): string
    {
        return <<<EOT
Estado do Jogo Mines:
- Minas Configuraias: {$gameState['minesCount']}
- Total Tiles: 25
- Gemas Encontradas: {$gameState['gemsFound']}
- Tiles Restantes: {$gameState['tilesRemaining']}
- Gemas Restantes: {$gameState['gemsRemaining']}

Analise Matematica (Engine Local):
- Probabilidade Proxima Gema: {$mathAnalysis['nextMoveProbability']['value']}
- Risco Acumulado: {$mathAnalysis['cumulativeRisk']}
- Derivada do Risco (Velocidade): {$mathAnalysis['riskDerivative']}
- Expectativa Matematica (EV): {$mathAnalysis['expectedUtility']}
- Sugestao Kelly: {$mathAnalysis['kellyOptimalBet']}
- Recomendacao Engine: {$mathAnalysis['recommendation']['action']}

Com base APENAS nestes numeros, qual a melhor decisao?
Seja direto: "Pare agora" ou "Continue com cautela". Justifique com 1 fato matematico.
EOT;
    }
}
