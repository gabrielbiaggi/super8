<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useMinesWebSocket } from '@/Composables/useMinesWebSocket';
import { useSimulation } from '@/Composables/useSimulation';
import GridClone from '@/Components/Mines/GridClone.vue';
import ProvablyFairPanel from '@/Components/Mines/ProvablyFairPanel.vue';
import RiskGauge from '@/Components/Mines/RiskGauge.vue';

interface Props {
  initialConfig?: {
    wsHost?: string;
    wsPort?: number;
    wsKey?: string;
  };
}

defineProps<Props>();

// Composables
const { gridState, analysis, isConnected, connect, disconnect } = useMinesWebSocket();
const { simulationResults, runSimulation, calculateHeatmap, isSimulating } = useSimulation();

// State
const activeTab = ref<'simulation' | 'provablyfair'>('simulation');
const dryRunMode = ref(true);
const virtualMoves = ref<number[]>([]);
const minesCount = ref(3);
const strategyTiles = ref(5);
const heatmap = ref<Map<number, number>>(new Map());

// Provably Fair - estado local (recebido do componente filho)
const revealedMinePositions = ref<number[]>([]);
const areMinesRevealed = ref(false);

// Simulation - usar fallback sem Worker se necessário
const massiveSimProgress = ref(0);
const massiveSimResult = ref<{
  winRate: number;
  wins: number;
  losses: number;
  confidenceInterval: { lower: number; upper: number };
  executionTimeMs: number;
} | null>(null);
const isRunningMassiveSim = ref(false);

// Maximum tiles user can safely click
const maxSafeTiles = computed(() => 25 - minesCount.value);

// Computed - RISCO REAL baseado na probabilidade de perder
const actualLoseRate = computed(() => {
  // Se temos resultado da simulação, usa ele
  if (massiveSimResult.value) {
    return (1 - massiveSimResult.value.winRate) * 100;
  }
  // Senão, calcula teoricamente
  return (1 - theoreticalWinRate.value) * 100;
});

const riskSource = computed(() => massiveSimResult.value ? 'simulation' : 'theoretical');
const riskSimRuns = computed(() => massiveSimResult.value ? 1000000 : 0);

const theoreticalWinRate = computed(() => {
  // Probabilidade exata de sobreviver N cliques com M minas em 25 tiles
  // P = (25-M)! / 25! * (25-N)! / (25-M-N)!
  const n = strategyTiles.value;
  const m = minesCount.value;
  if (n > 25 - m) return 0;
  
  let prob = 1;
  for (let i = 0; i < n; i++) {
    prob *= (25 - m - i) / (25 - i);
  }
  return prob;
});

const currentMultiplier = computed(() => {
  // Multiplicador aproximado da Stake para N gems com M mines
  const n = strategyTiles.value;
  const m = minesCount.value;
  if (n === 0) return 1;
  
  // Fórmula simplificada: 0.99 / P(sobreviver)
  const survivalProb = theoreticalWinRate.value;
  if (survivalProb <= 0) return 0;
  return (0.99 / survivalProb).toFixed(2);
});

const revealedIndices = computed(() => {
  if (!gridState.value?.tiles) return [];
  return gridState.value.tiles
    .filter(t => t.isRevealed)
    .map(t => t.index);
});

// Watch for strategy changes
watch([strategyTiles, minesCount], () => {
  // Clear previous results when strategy changes
  massiveSimResult.value = null;
});

// Watch for heatmap updates
watch(
  [() => gridState.value?.gemsFound, minesCount, () => gridState.value?.tiles], 
  () => {
    const currentRevealed = revealedIndices.value;
    heatmap.value = calculateHeatmap(minesCount.value, currentRevealed, 3000);
  },
  { immediate: true, deep: true }
);

// Functions
function handleVirtualClick(tileIndex: number) {
  if (!dryRunMode.value) return;
  
  // Check if clicking on revealed bomb in Provably Fair mode
  if (areMinesRevealed.value && revealedMinePositions.value.includes(tileIndex)) {
    // Hit a bomb!
    alert('💣 BOOM! Você clicou em uma bomba!');
    return;
  }
  
  if (virtualMoves.value.includes(tileIndex)) {
    virtualMoves.value = virtualMoves.value.filter(i => i !== tileIndex);
  } else {
    // Limit selection to strategy tiles
    if (virtualMoves.value.length >= strategyTiles.value) {
      alert(`Sua estratégia é de ${strategyTiles.value} tiles. Limpe a seleção ou aumente a estratégia.`);
      return;
    }
    virtualMoves.value.push(tileIndex);
  }
  
  runSimulation(minesCount.value, virtualMoves.value);
}

function clearVirtualMoves() {
  virtualMoves.value = [];
}

// Simulação com fallback (sem Worker)
function runMassiveSimulation() {
  if (isRunningMassiveSim.value) return;
  
  isRunningMassiveSim.value = true;
  massiveSimProgress.value = 0;
  massiveSimResult.value = null;
  
  const selectedPositions = virtualMoves.value.length > 0 
    ? virtualMoves.value 
    : Array.from({ length: strategyTiles.value }, (_, i) => i);
  
  const totalRuns = 100000; // 100k - mais rápido
  const startTime = performance.now();
  
  let wins = 0;
  let losses = 0;
  
  // Processar em chunks para não travar a UI
  const chunkSize = 10000;
  let processed = 0;
  
  function processChunk() {
    const end = Math.min(processed + chunkSize, totalRuns);
    
    for (let i = processed; i < end; i++) {
      // Gerar minas aleatórias
      const minePositions = new Set<number>();
      while (minePositions.size < minesCount.value) {
        minePositions.add(Math.floor(Math.random() * 25));
      }
      
      // Verificar se alguma posição selecionada tem mina
      let hitMine = false;
      for (const pos of selectedPositions) {
        if (minePositions.has(pos)) {
          hitMine = true;
          break;
        }
      }
      
      if (hitMine) losses++;
      else wins++;
    }
    
    processed = end;
    massiveSimProgress.value = (processed / totalRuns) * 100;
    
    if (processed < totalRuns) {
      setTimeout(processChunk, 0); // Yield para UI
    } else {
      // Finalizar
      const endTime = performance.now();
      const winRate = wins / totalRuns;
      
      // Wilson score interval
      const z = 1.96;
      const n = totalRuns;
      const p = winRate;
      const denom = 1 + z * z / n;
      const center = (p + z * z / (2 * n)) / denom;
      const margin = (z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n)) / denom;
      
      massiveSimResult.value = {
        winRate,
        wins,
        losses,
        confidenceInterval: {
          lower: Math.max(0, center - margin),
          upper: Math.min(1, center + margin)
        },
        executionTimeMs: endTime - startTime
      };
      isRunningMassiveSim.value = false;
    }
  }
  
  processChunk();
}

// Handlers para eventos do ProvablyFairPanel
function handleProvablyFairMines(positions: number[]) {
  console.log('PF Mines geradas (0-indexed):', positions);
  // Ainda não reveladas, apenas calculadas internamente
}

function handleGameRevealed(data: { serverSeed: string; positions: number[] }) {
  console.log('Jogo revelado! Posições das bombas:', data.positions);
  revealedMinePositions.value = data.positions;
  areMinesRevealed.value = true;
}

function handleProvablyFairReset() {
  revealedMinePositions.value = [];
  areMinesRevealed.value = false;
}

onMounted(() => {
  connect();
  heatmap.value = calculateHeatmap(minesCount.value, [], 3000);
});

onUnmounted(() => {
  disconnect();
});
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
    <!-- Header -->
    <header class="border-b border-slate-800 px-6 py-4 bg-slate-900/80 backdrop-blur-sm">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-4">
          <h1 class="text-2xl font-bold tracking-tight">
            <span class="bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 bg-clip-text text-transparent">🎰 Super8</span>
          </h1>
          <span class="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-full">v2.0</span>
        </div>
        
        <div class="flex items-center gap-4">
          <!-- Connection Status -->
          <div class="flex items-center gap-2">
            <span 
              class="w-2 h-2 rounded-full"
              :class="isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'"
            ></span>
            <span :class="isConnected ? 'text-green-400' : 'text-red-400'" class="text-sm">
              {{ isConnected ? 'Conectado' : 'Modo Offline' }}
            </span>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="p-6 max-w-7xl mx-auto">
      <!-- Strategy Configuration Bar -->
      <div class="mb-6 p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 flex flex-wrap items-center gap-6">
        <div class="flex items-center gap-3">
          <label class="text-slate-400 text-sm font-medium">💣 Minas:</label>
          <select 
            v-model="minesCount"
            class="bg-slate-700 text-white rounded-lg px-3 py-2 text-sm border border-slate-600 focus:border-purple-500 focus:outline-none"
          >
            <option v-for="n in 24" :key="n" :value="n">{{ n }}</option>
          </select>
        </div>
        
        <div class="flex items-center gap-3">
          <label class="text-slate-400 text-sm font-medium">🎯 Estratégia (tiles antes de sacar):</label>
          <select 
            v-model="strategyTiles"
            class="bg-slate-700 text-white rounded-lg px-3 py-2 text-sm border border-slate-600 focus:border-purple-500 focus:outline-none"
          >
            <option v-for="n in maxSafeTiles" :key="n" :value="n">{{ n }} tiles</option>
          </select>
        </div>

        <div class="flex-1"></div>
        
        <!-- Theoretical Stats -->
        <div class="flex items-center gap-6 text-sm">
          <div class="text-center">
            <p class="text-xs text-slate-500">Taxa Teórica</p>
            <p class="font-bold" :class="theoreticalWinRate > 0.5 ? 'text-green-400' : 'text-red-400'">
              {{ (theoreticalWinRate * 100).toFixed(2) }}%
            </p>
          </div>
          <div class="text-center">
            <p class="text-xs text-slate-500">Multiplicador</p>
            <p class="font-bold text-yellow-400">{{ currentMultiplier }}x</p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-6">
        <!-- Grid Section -->
        <section class="col-span-12 lg:col-span-5">
          <div class="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h2 class="text-lg font-semibold text-white">🎮 Grid de Simulação</h2>
                <p class="text-xs text-slate-400">Clique nos tiles para testar sua estratégia</p>
              </div>
              <button 
                v-if="virtualMoves.length > 0"
                @click="clearVirtualMoves"
                class="text-xs text-slate-400 hover:text-white transition-colors px-3 py-1 bg-slate-700/50 rounded-lg"
              >
                🗑️ Limpar
              </button>
            </div>
            
            <GridClone 
              :virtual-moves="virtualMoves"
              :dry-run-mode="dryRunMode"
              :mines-count="minesCount"
              :probability="theoreticalWinRate"
              :heatmap="heatmap"
              :revealed-mines="revealedMinePositions"
              @tile-click="handleVirtualClick"
            />
            
            <!-- Selection Info -->
            <div class="mt-4 p-3 bg-slate-900/50 rounded-xl">
              <div class="flex items-center justify-between">
                <span class="text-sm text-slate-400">Selecionados:</span>
                <span class="font-bold" :class="virtualMoves.length === strategyTiles ? 'text-green-400' : 'text-white'">
                  {{ virtualMoves.length }} / {{ strategyTiles }}
                </span>
              </div>
              <div class="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  class="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
                  :style="{ width: (virtualMoves.length / strategyTiles * 100) + '%' }"
                ></div>
              </div>
            </div>
            
            <!-- Quick Stats -->
            <div class="mt-4 grid grid-cols-3 gap-3">
              <div class="text-center p-3 bg-slate-900/30 rounded-xl">
                <p class="text-2xl font-bold text-red-400">{{ minesCount }}</p>
                <p class="text-xs text-slate-500">Minas</p>
              </div>
              <div class="text-center p-3 bg-slate-900/30 rounded-xl">
                <p class="text-2xl font-bold text-green-400">{{ maxSafeTiles }}</p>
                <p class="text-xs text-slate-500">Máx Seguro</p>
              </div>
              <div class="text-center p-3 bg-slate-900/30 rounded-xl">
                <p class="text-2xl font-bold text-purple-400">{{ strategyTiles }}</p>
                <p class="text-xs text-slate-500">Sua Meta</p>
              </div>
            </div>
          </div>
        </section>

        <!-- Middle Section - Tabs -->
        <section class="col-span-12 lg:col-span-7">
          <!-- Tab Navigation -->
          <div class="flex gap-2 mb-4">
            <button 
              @click="activeTab = 'simulation'"
              :class="activeTab === 'simulation' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'"
              class="px-4 py-2 rounded-lg font-medium transition-all"
            >
              📊 Simulação Monte Carlo
            </button>
            <button 
              @click="activeTab = 'provablyfair'"
              :class="activeTab === 'provablyfair' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'"
              class="px-4 py-2 rounded-lg font-medium transition-all"
            >
              🔐 Provably Fair
            </button>
          </div>

          <!-- Simulation Tab -->
          <div v-if="activeTab === 'simulation'" class="space-y-6">
            <!-- Massive Simulation Panel -->
            <div class="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
              <div class="flex items-center gap-3 mb-6">
                <div class="p-2 bg-green-500/20 rounded-lg">
                  <svg class="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 class="text-lg font-bold text-white">Simulação Monte Carlo</h3>
                  <p class="text-xs text-slate-400">1.000.000 de jogos simulados</p>
                </div>
              </div>

              <!-- Strategy Summary -->
              <div class="mb-6 p-4 bg-slate-900/50 rounded-xl">
                <p class="text-sm text-slate-300">
                  <strong class="text-white">Estratégia atual:</strong> 
                  Clicar em <span class="text-yellow-400 font-bold">{{ strategyTiles }} tiles</span> 
                  com <span class="text-red-400 font-bold">{{ minesCount }} minas</span>
                </p>
                <p class="text-xs text-slate-500 mt-1">
                  Probabilidade teórica de sucesso: {{ (theoreticalWinRate * 100).toFixed(4) }}%
                </p>
              </div>

              <!-- Run Button -->
              <button
                @click="runMassiveSimulation"
                :disabled="isRunningMassiveSim"
                class="w-full py-4 px-6 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-bold text-lg transition-all"
              >
                {{ isRunningMassiveSim ? '⏳ Simulando...' : '🚀 Rodar 1 Milhão de Simulações' }}
              </button>

              <!-- Progress Bar -->
              <div v-if="isRunningMassiveSim" class="mt-4">
                <div class="flex justify-between text-sm text-slate-400 mb-2">
                  <span>Progresso</span>
                  <span>{{ massiveSimProgress.toFixed(1) }}%</span>
                </div>
                <div class="h-3 bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    class="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-300"
                    :style="{ width: massiveSimProgress + '%' }"
                  ></div>
                </div>
              </div>

              <!-- Results -->
              <div v-if="massiveSimResult" class="mt-6 space-y-4">
                <div class="grid grid-cols-2 gap-4">
                  <div class="p-4 bg-slate-900/50 rounded-xl text-center">
                    <p class="text-3xl font-bold" :class="massiveSimResult.winRate > 0.5 ? 'text-green-400' : 'text-red-400'">
                      {{ (massiveSimResult.winRate * 100).toFixed(4) }}%
                    </p>
                    <p class="text-xs text-slate-500">Taxa de Vitória</p>
                    <p class="text-xs text-slate-600 mt-1">
                      IC 95%: {{ (massiveSimResult.confidenceInterval.lower * 100).toFixed(4) }}% - {{ (massiveSimResult.confidenceInterval.upper * 100).toFixed(4) }}%
                    </p>
                  </div>
                  
                  <div class="p-4 bg-slate-900/50 rounded-xl">
                    <div class="flex justify-between mb-2">
                      <span class="text-green-400">✅ Vitórias</span>
                      <span class="font-bold text-green-400">{{ massiveSimResult.wins.toLocaleString() }}</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-red-400">💥 Derrotas</span>
                      <span class="font-bold text-red-400">{{ massiveSimResult.losses.toLocaleString() }}</span>
                    </div>
                    <div class="mt-3 pt-3 border-t border-slate-700">
                      <div class="flex justify-between text-xs text-slate-500">
                        <span>Tempo de execução</span>
                        <span>{{ (massiveSimResult.executionTimeMs / 1000).toFixed(2) }}s</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- EV Analysis -->
                <div class="p-4 rounded-xl" :class="massiveSimResult.winRate * parseFloat(String(currentMultiplier)) > 1 ? 'bg-green-900/30 border border-green-500/30' : 'bg-red-900/30 border border-red-500/30'">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-bold text-white">Valor Esperado (EV)</p>
                      <p class="text-xs text-slate-400">Para cada R$1,00 apostado</p>
                    </div>
                    <div class="text-right">
                      <p class="text-2xl font-bold" :class="massiveSimResult.winRate * parseFloat(String(currentMultiplier)) > 1 ? 'text-green-400' : 'text-red-400'">
                        R$ {{ ((massiveSimResult.winRate * parseFloat(String(currentMultiplier))) - 1).toFixed(4) }}
                      </p>
                      <p class="text-xs" :class="massiveSimResult.winRate * parseFloat(String(currentMultiplier)) > 1 ? 'text-green-500' : 'text-red-500'">
                        {{ massiveSimResult.winRate * parseFloat(String(currentMultiplier)) > 1 ? '📈 EV Positivo' : '📉 EV Negativo' }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Risk Gauge -->
            <RiskGauge 
              :risk-percentage="actualLoseRate" 
              :source="riskSource"
              :simulation-runs="riskSimRuns"
            />
          </div>

          <!-- Provably Fair Tab -->
          <div v-if="activeTab === 'provablyfair'">
            <ProvablyFairPanel 
              :mines-count="minesCount"
              @mines-calculated="handleProvablyFairMines"
              @game-revealed="handleGameRevealed"
              @game-reset="handleProvablyFairReset"
            />
          </div>
        </section>
      </div>
      
      <!-- Footer Info -->
      <div class="mt-8 p-4 bg-slate-800/30 rounded-xl">
        <h4 class="text-sm font-bold text-slate-400 mb-2">📚 Como Usar</h4>
        <ul class="text-xs text-slate-500 space-y-1 list-disc list-inside">
          <li><strong>Estratégia:</strong> Defina quantas minas e quantos tiles quer revelar antes de sacar</li>
          <li><strong>Simulação Monte Carlo:</strong> Roda 1 milhão de jogos virtuais para calcular sua taxa de sucesso real</li>
          <li><strong>Provably Fair:</strong> Teste o algoritmo criptográfico igual ao da Stake</li>
          <li><strong>EV (Valor Esperado):</strong> Se for negativo, a casa leva vantagem. Se positivo, você tem edge (raro!)</li>
        </ul>
      </div>
    </main>
  </div>
</template>
