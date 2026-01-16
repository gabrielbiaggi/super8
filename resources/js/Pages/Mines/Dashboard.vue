<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useMinesWebSocket } from '@/Composables/useMinesWebSocket';
import { useSimulation } from '@/Composables/useSimulation';
import GridClone from '@/Components/Mines/GridClone.vue';
import ProbabilityOverlay from '@/Components/Mines/ProbabilityOverlay.vue';
import SimulationPanel from '@/Components/Mines/SimulationPanel.vue';
import RiskGauge from '@/Components/Mines/RiskGauge.vue';

interface Props {
  initialConfig?: {
    wsHost?: string;
    wsPort?: number;
    wsKey?: string;
  };
}

// Props disponíveis para uso futuro com websocket config
defineProps<Props>();

const { gridState, analysis, isConnected, connect, disconnect } = useMinesWebSocket();
const { simulationResults, runSimulation, isSimulating } = useSimulation();

const dryRunMode = ref(false);
const virtualMoves = ref<number[]>([]);
const minesCount = ref(3);

const overallRisk = computed(() => {
  if (!analysis.value) return 0;
  return Math.min(100, (analysis.value.metrics?.cumulativeRisk || 0) * 100);
});

const probabilityColor = computed(() => {
  const prob = analysis.value?.nextMoveProbability?.value || 0;
  if (prob > 0.8) return 'text-green-400';
  if (prob > 0.6) return 'text-yellow-400';
  return 'text-red-400';
});

const currentProbability = computed(() => {
  if (!analysis.value?.nextMoveProbability?.value) {
    // Calculate locally if no server data
    const gemsFound = gridState.value?.gemsFound || 0;
    const mines = minesCount.value;
    const remaining = 25 - gemsFound;
    const remainingGems = (25 - mines) - gemsFound;
    return remaining > 0 ? remainingGems / remaining : 0;
  }
  return analysis.value.nextMoveProbability.value;
});

function handleVirtualClick(tileIndex: number) {
  if (!dryRunMode.value) return;
  
  if (virtualMoves.value.includes(tileIndex)) {
    virtualMoves.value = virtualMoves.value.filter(i => i !== tileIndex);
  } else {
    virtualMoves.value.push(tileIndex);
  }
  
  // Roda simulacao Monte Carlo para os movimentos virtuais
  runSimulation(minesCount.value, virtualMoves.value);
}

function clearVirtualMoves() {
  virtualMoves.value = [];
}

onMounted(() => {
  connect();
});

onUnmounted(() => {
  disconnect();
});
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
    <!-- Header -->
    <header class="border-b border-slate-800 px-6 py-4 glass-dark">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-4">
          <h1 class="text-2xl font-bold tracking-tight">
            <span class="gradient-text">🎰 Super8</span>
          </h1>
        </div>
        
        <div class="flex items-center gap-4">
          <!-- Connection Status -->
          <div class="flex items-center gap-2">
            <span 
              class="w-2 h-2 rounded-full animate-pulse"
              :class="isConnected ? 'bg-green-400' : 'bg-red-400'"
            ></span>
            <span :class="isConnected ? 'text-green-400' : 'text-red-400'" class="text-sm">
              {{ isConnected ? 'Conectado' : 'Aguardando extensão' }}
            </span>
          </div>
          
          <!-- Simulation Mode Toggle -->
          <button 
            @click="dryRunMode = !dryRunMode"
            :class="dryRunMode ? 'bg-gradient-to-r from-yellow-600 to-orange-600' : 'bg-slate-700 hover:bg-slate-600'"
            class="px-4 py-2 rounded-lg text-white text-sm font-medium transition-all duration-300 hover:scale-105"
          >
            {{ dryRunMode ? '✨ Simulação ATIVA' : '🎮 Modo Simulação' }}
          </button>
          
          <!-- Mines Count Selector -->
          <div class="flex items-center gap-2 bg-slate-800/50 rounded-lg px-3 py-2">
            <label class="text-slate-400 text-sm">Minas:</label>
            <select 
              v-model="minesCount"
              class="bg-slate-700 text-white rounded px-2 py-1 text-sm border border-slate-600 focus:border-purple-500 focus:outline-none"
            >
              <option v-for="n in 24" :key="n" :value="n">{{ n }}</option>
            </select>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="p-6 max-w-7xl mx-auto">
      <div class="grid grid-cols-12 gap-6">
        <!-- Grid Section -->
        <section class="col-span-12 lg:col-span-5">
          <div class="glass rounded-2xl p-6 fade-in">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-semibold text-white">Grid em Tempo Real</h2>
              <button 
                v-if="dryRunMode && virtualMoves.length > 0"
                @click="clearVirtualMoves"
                class="text-xs text-slate-400 hover:text-white transition-colors"
              >
                Limpar seleção
              </button>
            </div>
            
            <GridClone 
              :virtual-moves="virtualMoves"
              :dry-run-mode="dryRunMode"
              :mines-count="minesCount"
              :probability="currentProbability"
              @tile-click="handleVirtualClick"
            />
            
            <!-- Quick Stats under Grid -->
            <div class="mt-4 grid grid-cols-3 gap-3">
              <div class="text-center p-3 bg-slate-800/30 rounded-xl">
                <p class="text-2xl font-bold text-cyan-400">{{ minesCount }}</p>
                <p class="text-xs text-slate-500">Minas</p>
              </div>
              <div class="text-center p-3 bg-slate-800/30 rounded-xl">
                <p class="text-2xl font-bold text-green-400">{{ gridState?.gemsFound || 0 }}</p>
                <p class="text-xs text-slate-500">Reveladas</p>
              </div>
              <div class="text-center p-3 bg-slate-800/30 rounded-xl">
                <p class="text-2xl font-bold text-purple-400">{{ 25 - minesCount - (gridState?.gemsFound || 0) }}</p>
                <p class="text-xs text-slate-500">Restantes</p>
              </div>
            </div>
          </div>
        </section>

        <!-- Analysis Section -->
        <section class="col-span-12 lg:col-span-4">
          <div class="glass rounded-2xl p-6 fade-in space-y-6">
            <ProbabilityOverlay 
              :analysis="analysis"
              :probability-color="probabilityColor"
              :probability="currentProbability"
              :mines-count="minesCount"
              :gems-found="gridState?.gemsFound || 0"
            />
            
            <RiskGauge :risk-percentage="overallRisk" />
            
            <!-- Recommendation Card -->
            <div 
              v-if="analysis?.metrics?.recommendation"
              class="p-4 rounded-xl border-2 transition-all duration-500"
              :class="{
                'bg-green-900/30 border-green-500 shadow-green-500/20 shadow-lg': analysis.metrics.recommendation.action === 'CONTINUAR',
                'bg-yellow-900/30 border-yellow-500 shadow-yellow-500/20 shadow-lg': analysis.metrics.recommendation.action === 'CONSIDERAR',
                'bg-orange-900/30 border-orange-500 shadow-orange-500/20 shadow-lg': analysis.metrics.recommendation.action === 'RISCO_MEDIO',
                'bg-red-900/30 border-red-500 shadow-red-500/20 shadow-lg animate-pulse': analysis.metrics.recommendation.action === 'PARAR_RETIRAR'
              }"
            >
              <div class="flex items-center gap-3">
                <span class="text-3xl">
                  {{ analysis.metrics.recommendation.action === 'CONTINUAR' ? '✅' : 
                     analysis.metrics.recommendation.action === 'CONSIDERAR' ? '⚠️' : 
                     analysis.metrics.recommendation.action === 'RISCO_MEDIO' ? '🟠' : '🛑' }}
                </span>
                <div>
                  <p class="text-white font-bold text-lg">{{ analysis.metrics.recommendation.action.replace('_', ' ') }}</p>
                  <p class="text-slate-300 text-sm">{{ analysis.metrics.recommendation.message }}</p>
                </div>
              </div>
            </div>
            
            <!-- No Data State -->
            <div v-else class="p-6 rounded-xl bg-slate-800/30 text-center">
              <p class="text-slate-400 text-sm">
                {{ isConnected ? 'Aguardando dados do jogo...' : 'Conecte a extensão para começar' }}
              </p>
              <p class="text-slate-500 text-xs mt-2">
                Instale a extensão e abra o Mines na Stake
              </p>
            </div>
          </div>
        </section>

        <!-- Simulation Section -->
        <section class="col-span-12 lg:col-span-3">
          <SimulationPanel 
            :results="simulationResults"
            :is-simulating="isSimulating"
            :virtual-moves="virtualMoves"
            :mines-count="minesCount"
          />
        </section>
      </div>
      
      <!-- Footer Info -->
      <div class="mt-8 text-center text-slate-600 text-sm">
        <p>
          💡 Dica: Use o <strong>Modo Simulação</strong> para testar estratégias virtuais sem risco real
        </p>
      </div>
    </main>
  </div>
</template>
