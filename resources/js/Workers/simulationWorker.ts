// Simulation Worker - Runs 1M Monte Carlo simulations off main thread
// Tests SPECIFIC tile positions selected by the user

interface SimulationRequest {
  type: 'RUN_SIMULATION';
  selectedPositions: number[]; // POSIÇÕES ESPECÍFICAS que o usuário selecionou
  minesCount: number;
  totalRuns: number;
}

interface ProgressUpdate {
  type: 'PROGRESS';
  completed: number;
  total: number;
  currentWinRate: number;
}

interface SimulationResult {
  type: 'RESULT';
  wins: number;
  losses: number;
  winRate: number;
  confidenceInterval: { lower: number; upper: number };
  executionTimeMs: number;
  runsCompleted: number;
  testedPositions: number[];
}

self.onmessage = (event: MessageEvent<SimulationRequest>) => {
  const { selectedPositions, minesCount, totalRuns } = event.data;
  
  const startTime = performance.now();
  let wins = 0;
  let losses = 0;
  
  const REPORT_INTERVAL = 100000;
  
  for (let i = 0; i < totalRuns; i++) {
    // Gerar posições aleatórias de minas para este jogo
    const minePositions = new Set<number>();
    while (minePositions.size < minesCount) {
      minePositions.add(Math.floor(Math.random() * 25));
    }
    
    // Verificar se ALGUMA das posições selecionadas pelo usuário tem mina
    let hitMine = false;
    for (const pos of selectedPositions) {
      if (minePositions.has(pos)) {
        hitMine = true;
        break;
      }
    }
    
    if (hitMine) {
      losses++;
    } else {
      wins++;
    }
    
    // Report progress periodically
    if ((i + 1) % REPORT_INTERVAL === 0) {
      const progress: ProgressUpdate = {
        type: 'PROGRESS',
        completed: i + 1,
        total: totalRuns,
        currentWinRate: wins / (i + 1)
      };
      self.postMessage(progress);
    }
  }
  
  const endTime = performance.now();
  const winRate = wins / totalRuns;
  
  // Calculate 95% confidence interval using Wilson score
  const z = 1.96;
  const n = totalRuns;
  const p = winRate;
  const denominator = 1 + z * z / n;
  const center = (p + z * z / (2 * n)) / denominator;
  const margin = (z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n)) / denominator;
  
  const result: SimulationResult = {
    type: 'RESULT',
    wins,
    losses,
    winRate,
    confidenceInterval: {
      lower: Math.max(0, center - margin),
      upper: Math.min(1, center + margin)
    },
    executionTimeMs: endTime - startTime,
    runsCompleted: totalRuns,
    testedPositions: selectedPositions
  };
  
  self.postMessage(result);
};
