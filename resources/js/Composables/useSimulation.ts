import { ref } from 'vue';

interface SimulationResults {
  win_rate: number;
  loss_rate: number;
  confidence_95: { lower: number; upper: number };
  expected_value: number;
  variance: number;
  sharpe_ratio: number;
  simulations_count: number;
  wins: number;
  losses: number;
}

export function useSimulation() {
  const simulationResults = ref<SimulationResults | null>(null);
  const isSimulating = ref(false);

  async function runSimulation(minesCount: number, targetMoves: number[]): Promise<void> {
    if (targetMoves.length === 0) {
      simulationResults.value = null;
      return;
    }

    isSimulating.value = true;

    try {
      // Try server-side simulation first
      const response = await fetch('/api/mines/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          minesCount,
          targetMoves,
          simulations: 10000,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        simulationResults.value = data.results;
      } else {
        // Fallback to client-side simulation
        simulationResults.value = await runClientSideSimulation(minesCount, targetMoves);
      }
    } catch (e) {
      // Fallback to client-side simulation
      simulationResults.value = await runClientSideSimulation(minesCount, targetMoves);
    } finally {
      isSimulating.value = false;
    }
  }

  async function runClientSideSimulation(
    minesCount: number, 
    targetMoves: number[], 
    simulations: number = 10000
  ): Promise<SimulationResults> {
    // Simulate in a non-blocking way
    await new Promise(resolve => setTimeout(resolve, 100));

    let wins = 0;
    let losses = 0;
    const results: number[] = [];

    for (let i = 0; i < simulations; i++) {
      const minePositions = generateRandomMines(minesCount);
      const survived = executeStrategy(targetMoves, minePositions);
      
      if (survived) {
        wins++;
      } else {
        losses++;
      }
      
      results.push(survived ? 1 : 0);

      // Yield to prevent UI freeze every 1000 iterations
      if (i % 1000 === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }

    const winRate = wins / simulations;
    const multiplier = calculateMultiplier(targetMoves.length, minesCount);
    const expectedValue = (winRate * multiplier) - (1 - winRate);
    const variance = calculateVariance(results);
    const sharpeRatio = variance > 0 ? (winRate / Math.sqrt(variance)) : 0;

    return {
      win_rate: winRate,
      loss_rate: losses / simulations,
      confidence_95: calculateWilsonInterval(wins, simulations),
      expected_value: expectedValue,
      variance,
      sharpe_ratio: sharpeRatio,
      simulations_count: simulations,
      wins,
      losses,
    };
  }

  function generateRandomMines(count: number): number[] {
    const positions = Array.from({ length: 25 }, (_, i) => i);
    
    // Fisher-Yates shuffle
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    
    return positions.slice(0, count);
  }

  function executeStrategy(moves: number[], mines: number[]): boolean {
    for (const move of moves) {
      if (mines.includes(move)) {
        return false;
      }
    }
    return true;
  }

  function calculateMultiplier(gemsRevealed: number, mines: number): number {
    if (gemsRevealed <= 0) return 1;
    
    const houseEdge = 0.01;
    let product = 1.0;
    
    for (let i = 0; i < gemsRevealed; i++) {
      const numerator = 25 - mines - i;
      const denominator = 25 - i;
      
      if (denominator <= 0 || numerator <= 0) break;
      product *= numerator / denominator;
    }
    
    return product > 0 ? (1 / product) * (1 - houseEdge) : 1;
  }

  function calculateVariance(results: number[]): number {
    if (results.length === 0) return 0;
    
    const mean = results.reduce((a, b) => a + b, 0) / results.length;
    const squaredDiffs = results.map(x => Math.pow(x - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / results.length;
  }

  function calculateWilsonInterval(wins: number, total: number): { lower: number; upper: number } {
    if (total <= 0) return { lower: 0, upper: 1 };
    
    const z = 1.96;
    const p = wins / total;
    const n = total;
    
    const denominator = 1 + (z * z / n);
    const center = p + (z * z / (2 * n));
    const spread = z * Math.sqrt((p * (1 - p) / n) + (z * z / (4 * n * n)));
    
    return {
      lower: (center - spread) / denominator,
      upper: (center + spread) / denominator,
    };
  }

  function clearResults() {
    simulationResults.value = null;
  }

  function calculateHeatmap(
    minesCount: number,
    revealedIndices: number[],
    simulations: number = 2000
  ): Map<number, number> {
    const counts = new Map<number, number>();
    const availableIndices = Array.from({ length: 25 }, (_, i) => i)
      .filter(i => !revealedIndices.includes(i));

    // Initialize counts
    availableIndices.forEach(i => counts.set(i, 0));

    if (availableIndices.length < minesCount) {
       // Impossible state or game over
       return new Map();
    }

    for (let i = 0; i < simulations; i++) {
      // Fisher-Yates shuffle for random mine placement
      const currentAvailable = [...availableIndices];
      for (let j = currentAvailable.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1));
        [currentAvailable[j], currentAvailable[k]] = [currentAvailable[k], currentAvailable[j]];
      }
      
      const mines = currentAvailable.slice(0, minesCount);
      mines.forEach(index => {
        counts.set(index, (counts.get(index) || 0) + 1);
      });
    }

    // Convert mine counts to Safe Probability (0 to 1)
    const safetyMap = new Map<number, number>();
    counts.forEach((mineCount, index) => {
      // Probabilidade de SER UMA MINA = mineCount / simulations
      // Probabilidade de SER SEGURO = 1 - (mineCount / simulations)
      safetyMap.set(index, 1 - (mineCount / simulations));
    });

    return safetyMap;
  }

  return { 
    simulationResults, 
    runSimulation,
    calculateHeatmap,
    isSimulating,
    clearResults,
  };
}
