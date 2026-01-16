<script setup lang="ts">
import { computed } from 'vue';

interface Analysis {
  nextMoveProbability?: { value: number; confidence?: { lower: number; upper: number } };
  metrics?: {
    cumulativeRisk?: number;
    riskDerivative?: number;
    expectedUtility?: number;
    kellyOptimalBet?: number;
  };
}

interface Props {
  analysis?: Analysis | null;
  probabilityColor: string;
  probability: number;
  minesCount: number;
  gemsFound: number;
}

const props = defineProps<Props>();

const probabilityPercent = computed(() => {
  return (props.probability * 100).toFixed(1);
});

const expectedUtility = computed(() => {
  return props.analysis?.metrics?.expectedUtility?.toFixed(4) || '0.0000';
});

const kellyBet = computed(() => {
  const kelly = props.analysis?.metrics?.kellyOptimalBet || 0;
  return (kelly * 100).toFixed(2);
});

const confidenceInterval = computed(() => {
  const ci = props.analysis?.nextMoveProbability?.confidence;
  if (!ci) return null;
  return {
    lower: (ci.lower * 100).toFixed(1),
    upper: (ci.upper * 100).toFixed(1)
  };
});

const multiplier = computed(() => {
  // Calculate approximate multiplier
  const gemsRevealed = props.gemsFound;
  if (gemsRevealed <= 0) return 1;
  
  const houseEdge = 0.01;
  let product = 1.0;
  
  for (let i = 0; i < gemsRevealed; i++) {
    const numerator = 25 - props.minesCount - i;
    const denominator = 25 - i;
    
    if (denominator <= 0 || numerator <= 0) break;
    product *= numerator / denominator;
  }
  
  return product > 0 ? ((1 / product) * (1 - houseEdge)).toFixed(2) : '1.00';
});
</script>

<template>
  <div class="space-y-4">
    <h2 class="text-lg font-semibold text-white flex items-center gap-2">
      📊 Análise Probabilística
    </h2>
    
    <!-- Main Probability Display -->
    <div class="text-center p-6 rounded-xl bg-gradient-to-br from-slate-800/50 to-slate-900/50">
      <p class="text-sm text-slate-400 mb-2">Probabilidade do Próximo Move</p>
      <p 
        class="text-5xl font-black"
        :class="probabilityColor"
      >
        {{ probabilityPercent }}%
      </p>
      <p v-if="confidenceInterval" class="text-xs text-slate-500 mt-2">
        IC 95%: {{ confidenceInterval.lower }}% - {{ confidenceInterval.upper }}%
      </p>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-2 gap-3">
      <!-- Expected Value -->
      <div class="p-4 rounded-xl bg-slate-800/30 text-center">
        <p class="text-sm text-slate-400 mb-1">Valor Esperado</p>
        <p 
          class="text-xl font-bold"
          :class="Number(expectedUtility) > 0 ? 'text-green-400' : 'text-red-400'"
        >
          {{ expectedUtility }}
        </p>
      </div>
      
      <!-- Kelly Bet -->
      <div class="p-4 rounded-xl bg-slate-800/30 text-center">
        <p class="text-sm text-slate-400 mb-1">Kelly Ótimo</p>
        <p class="text-xl font-bold text-purple-400">
          {{ kellyBet }}%
        </p>
      </div>
      
      <!-- Multiplier -->
      <div class="p-4 rounded-xl bg-slate-800/30 text-center">
        <p class="text-sm text-slate-400 mb-1">Multiplicador</p>
        <p class="text-xl font-bold text-cyan-400">
          {{ multiplier }}x
        </p>
      </div>
      
      <!-- Risk Derivative -->
      <div class="p-4 rounded-xl bg-slate-800/30 text-center">
        <p class="text-sm text-slate-400 mb-1">Δ Risco</p>
        <p class="text-xl font-bold text-orange-400">
          {{ analysis?.metrics?.riskDerivative?.toFixed(4) || '0.0000' }}
        </p>
      </div>
    </div>
  </div>
</template>
