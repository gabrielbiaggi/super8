<script setup lang="ts">
import { computed } from 'vue';

interface SimulationResults {
  win_rate?: number;
  loss_rate?: number;
  confidence_95?: { lower: number; upper: number };
  expected_value?: number;
  variance?: number;
  sharpe_ratio?: number;
  simulations_count?: number;
  wins?: number;
  losses?: number;
}

interface Props {
  results?: SimulationResults | null;
  isSimulating: boolean;
  virtualMoves: number[];
  minesCount: number;
}

const props = defineProps<Props>();

const winRatePercent = computed(() => {
  return ((props.results?.win_rate || 0) * 100).toFixed(2);
});

const expectedValue = computed(() => {
  return (props.results?.expected_value || 0).toFixed(4);
});

const sharpeRatio = computed(() => {
  return (props.results?.sharpe_ratio || 0).toFixed(3);
});

const confidence95 = computed(() => {
  const ci = props.results?.confidence_95;
  if (!ci) return null;
  return {
    lower: (ci.lower * 100).toFixed(2),
    upper: (ci.upper * 100).toFixed(2)
  };
});

const simulatedMultiplier = computed(() => {
  const moves = props.virtualMoves.length;
  if (moves <= 0) return 1;
  
  const houseEdge = 0.01;
  let product = 1.0;
  
  for (let i = 0; i < moves; i++) {
    const numerator = 25 - props.minesCount - i;
    const denominator = 25 - i;
    
    if (denominator <= 0 || numerator <= 0) break;
    product *= numerator / denominator;
  }
  
  return product > 0 ? ((1 / product) * (1 - houseEdge)).toFixed(2) : '1.00';
});
</script>

<template>
  <div class="glass rounded-2xl p-6 fade-in h-full">
    <h2 class="text-lg font-semibold text-white mb-4 flex items-center gap-2">
      🎲 Simulação Monte Carlo
    </h2>
    
    <!-- No Moves Selected -->
    <div v-if="virtualMoves.length === 0" class="text-center py-8">
      <p class="text-4xl mb-4">🎮</p>
      <p class="text-slate-400 text-sm">
        Ative o <strong>Modo Simulação</strong> e clique nas casas para simular uma estratégia
      </p>
    </div>
    
    <!-- Simulating State -->
    <div v-else-if="isSimulating" class="text-center py-8">
      <div class="animate-spin w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
      <p class="text-slate-400 text-sm">Executando 10.000 simulações...</p>
    </div>
    
    <!-- Results -->
    <div v-else-if="results" class="space-y-4">
      <!-- Strategy Info -->
      <div class="p-3 bg-slate-800/50 rounded-lg">
        <p class="text-xs text-slate-400 mb-1">Estratégia Selecionada</p>
        <p class="text-white font-medium">
          {{ virtualMoves.length }} movimentos • {{ minesCount }} minas
        </p>
        <p class="text-cyan-400 text-sm mt-1">
          Multiplicador: {{ simulatedMultiplier }}x
        </p>
      </div>
      
      <!-- Win Rate -->
      <div class="text-center p-4 rounded-xl bg-gradient-to-br from-slate-800/50 to-slate-900/50">
        <p class="text-sm text-slate-400 mb-1">Taxa de Vitória</p>
        <p 
          class="text-4xl font-black"
          :class="Number(winRatePercent) > 50 ? 'text-green-400' : 'text-red-400'"
        >
          {{ winRatePercent }}%
        </p>
        <p v-if="confidence95" class="text-xs text-slate-500 mt-1">
          IC 95%: {{ confidence95.lower }}% - {{ confidence95.upper }}%
        </p>
      </div>
      
      <!-- Stats -->
      <div class="grid grid-cols-2 gap-2 text-sm">
        <div class="p-3 bg-slate-800/30 rounded-lg text-center">
          <p class="text-slate-400 text-xs">Valor Esperado</p>
          <p 
            class="font-bold"
            :class="Number(expectedValue) > 0 ? 'text-green-400' : 'text-red-400'"
          >
            {{ expectedValue }}
          </p>
        </div>
        
        <div class="p-3 bg-slate-800/30 rounded-lg text-center">
          <p class="text-slate-400 text-xs">Sharpe Ratio</p>
          <p class="font-bold text-purple-400">{{ sharpeRatio }}</p>
        </div>
        
        <div class="p-3 bg-slate-800/30 rounded-lg text-center">
          <p class="text-slate-400 text-xs">Vitórias</p>
          <p class="font-bold text-green-400">{{ results.wins?.toLocaleString() }}</p>
        </div>
        
        <div class="p-3 bg-slate-800/30 rounded-lg text-center">
          <p class="text-slate-400 text-xs">Derrotas</p>
          <p class="font-bold text-red-400">{{ results.losses?.toLocaleString() }}</p>
        </div>
      </div>
      
      <!-- Recommendation -->
      <div 
        class="p-3 rounded-lg text-center text-sm"
        :class="Number(expectedValue) > 0 ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'"
      >
        {{ Number(expectedValue) > 0 ? '✅ Estratégia com EV positivo!' : '⚠️ Estratégia com EV negativo' }}
      </div>
      
      <!-- Simulations Count -->
      <p class="text-xs text-slate-600 text-center">
        Baseado em {{ results.simulations_count?.toLocaleString() }} simulações
      </p>
    </div>
  </div>
</template>
