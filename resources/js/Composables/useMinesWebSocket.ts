import { ref, onUnmounted } from 'vue';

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
  nextMoveProbability: { value: number; confidence: { lower: number; upper: number } };
  metrics: {
    cumulativeRisk: number;
    riskDerivative: number;
    expectedUtility: number;
    kellyOptimalBet: number;
    recommendation: {
      action: string;
      confidence: number;
      message: string;
    };
  };
  aiStats?: {
    success: boolean;
    analysis: string;
    model?: string;
  };
}

export function useMinesWebSocket() {
  const gridState = ref<GridState | null>(null);
  const analysis = ref<Analysis | null>(null);
  const isConnected = ref(false);

  let pollingInterval: ReturnType<typeof setInterval> | null = null;

  function connect() {
    // Try to connect via Server-Sent Events or polling
    // For now, we'll use a simple polling mechanism that listens for updates
    
    // Check if there's data from the extension
    startPolling();
    
    // Try to connect to Echo/Reverb if available
    tryEchoConnection();
  }

  function startPolling() {
    pollingInterval = setInterval(async () => {
      try {
        // This endpoint would return the latest game state if available
        const response = await fetch('/api/mines/analysis?minesCount=3&gemsFound=0');
        
        if (response.ok) {
          isConnected.value = true;
        }
      } catch (e) {
        // Silent fail - extension may not be sending data yet
      }
    }, 5000);
  }

  function tryEchoConnection() {
    // Dynamic import to avoid errors if Echo is not configured
    import('laravel-echo').then(({ default: Echo }) => {
      import('pusher-js').then(({ default: Pusher }) => {
        // @ts-ignore
        window.Pusher = Pusher;
        
        const echo = new Echo({
          broadcaster: 'reverb',
          key: import.meta.env.VITE_REVERB_APP_KEY || 'super8',
          wsHost: import.meta.env.VITE_REVERB_HOST || 'localhost',
          wsPort: import.meta.env.VITE_REVERB_PORT ? Number(import.meta.env.VITE_REVERB_PORT) : 8080,
          wssPort: import.meta.env.VITE_REVERB_PORT ? Number(import.meta.env.VITE_REVERB_PORT) : 443,
          forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
          enabledTransports: ['ws', 'wss'],
        });

        echo.channel('mines.global')
          .listen('GameStateUpdated', (event: any) => {
            gridState.value = event.gridState;
            analysis.value = event.analysis;
            isConnected.value = true;
          });

        echo.connector.pusher.connection.bind('connected', () => {
          isConnected.value = true;
          console.log('[Super8] WebSocket conectado');
        });

        echo.connector.pusher.connection.bind('disconnected', () => {
          isConnected.value = false;
          console.log('[Super8] WebSocket desconectado');
        });

        echo.connector.pusher.connection.bind('error', (err: any) => {
          console.log('[Super8] WebSocket erro:', err);
          // Continue with polling
        });
      }).catch(() => {
        console.log('[Super8] Pusher não disponível, usando polling');
      });
    }).catch(() => {
      console.log('[Super8] Echo não disponível, usando polling');
    });
  }

  function disconnect() {
    if (pollingInterval) {
      clearInterval(pollingInterval);
    }
    isConnected.value = false;
  }

  // Simulate receiving data for demo purposes
  function simulateData(minesCount: number, gemsFound: number) {
    const remainingTiles = 25 - gemsFound;
    const remainingGems = (25 - minesCount) - gemsFound;
    const probability = remainingTiles > 0 ? remainingGems / remainingTiles : 0;
    
    gridState.value = {
      tiles: [],
      minesCount,
      multiplier: 1,
      betAmount: 0,
      isActive: true,
      gemsFound,
    };
    
    analysis.value = {
      nextMoveProbability: {
        value: probability,
        confidence: {
          lower: Math.max(0, probability - 0.1),
          upper: Math.min(1, probability + 0.1),
        },
      },
      metrics: {
        cumulativeRisk: gemsFound / 25,
        riskDerivative: minesCount / remainingTiles,
        expectedUtility: probability * 0.5 - (1 - probability) * 1,
        kellyOptimalBet: Math.max(0, Math.min(0.25, probability - 0.5)),
        recommendation: {
            action: probability > 0.8 ? 'CONTINUAR' : probability > 0.6 ? 'CONSIDERAR' : probability > 0.5 ? 'RISCO_MEDIO' : 'PARAR_RETIRAR',
            confidence: probability,
            message: probability > 0.8 ? 'Probabilidade favorável. Pode continuar.' : 
                     probability > 0.6 ? 'Risco aceitável, mas considere retirar.' :
                     probability > 0.5 ? 'Risco elevado. Retirar é recomendado.' :
                     'PARE! Probabilidade desfavorável.',
        },
      }
    };
  }

  onUnmounted(() => disconnect());

  return { 
    gridState, 
    analysis, 
    isConnected, 
    connect, 
    disconnect,
    simulateData,
  };
}
