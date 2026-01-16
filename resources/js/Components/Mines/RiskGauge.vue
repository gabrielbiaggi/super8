<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  riskPercentage: number; // Probabilidade de PERDER (0-100)
  source?: 'theoretical' | 'simulation';
  simulationRuns?: number;
}

const props = withDefaults(defineProps<Props>(), {
  source: 'theoretical',
  simulationRuns: 0
});

const riskLevel = computed(() => {
  if (props.riskPercentage < 20) return 'VERY_LOW';
  if (props.riskPercentage < 40) return 'LOW';
  if (props.riskPercentage < 60) return 'MEDIUM';
  if (props.riskPercentage < 80) return 'HIGH';
  return 'VERY_HIGH';
});

const riskColor = computed(() => {
  if (props.riskPercentage < 20) return 'from-green-500 to-emerald-500';
  if (props.riskPercentage < 40) return 'from-lime-500 to-green-500';
  if (props.riskPercentage < 60) return 'from-yellow-500 to-orange-500';
  if (props.riskPercentage < 80) return 'from-orange-500 to-red-500';
  return 'from-red-500 to-rose-600';
});

const riskTextColor = computed(() => {
  if (props.riskPercentage < 20) return 'text-green-400';
  if (props.riskPercentage < 40) return 'text-lime-400';
  if (props.riskPercentage < 60) return 'text-yellow-400';
  if (props.riskPercentage < 80) return 'text-orange-400';
  return 'text-red-400';
});

const riskEmoji = computed(() => {
  if (props.riskPercentage < 20) return '🟢';
  if (props.riskPercentage < 40) return '🟡';
  if (props.riskPercentage < 60) return '🟠';
  if (props.riskPercentage < 80) return '🔴';
  return '💀';
});

const riskDescription = computed(() => {
  const levels: Record<string, string> = {
    'VERY_LOW': 'Muito Baixo - Boa chance de sucesso!',
    'LOW': 'Baixo - Relativamente seguro',
    'MEDIUM': 'Médio - Risco considerável',
    'HIGH': 'Alto - Provável perda',
    'VERY_HIGH': 'Muito Alto - Quase certo de perder!'
  };
  return levels[riskLevel.value];
});

const gaugeRotation = computed(() => {
  // Convert percentage to rotation (-90 to 90 degrees)
  return -90 + (props.riskPercentage * 1.8);
});

const winChance = computed(() => 100 - props.riskPercentage);
</script>

<template>
  <div class="p-5 rounded-2xl bg-slate-800/50 border border-slate-700/50">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-semibold text-white flex items-center gap-2">
        {{ riskEmoji }} Medidor de Risco
      </h3>
      <span class="text-xs px-2 py-1 rounded-full" :class="source === 'simulation' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'">
        {{ source === 'simulation' ? `📊 ${simulationRuns.toLocaleString()} simulações` : '📐 Cálculo Teórico' }}
      </span>
    </div>
    
    <!-- Main Stats -->
    <div class="grid grid-cols-2 gap-4 mb-6">
      <!-- Win Chance -->
      <div class="text-center p-4 bg-green-900/20 rounded-xl border border-green-500/20">
        <p class="text-3xl font-black text-green-400">
          {{ winChance.toFixed(2) }}%
        </p>
        <p class="text-xs text-green-500/70 mt-1">Chance de Ganhar</p>
      </div>
      
      <!-- Lose Chance -->
      <div class="text-center p-4 bg-red-900/20 rounded-xl border border-red-500/20">
        <p class="text-3xl font-black text-red-400">
          {{ riskPercentage.toFixed(2) }}%
        </p>
        <p class="text-xs text-red-500/70 mt-1">Chance de Perder</p>
      </div>
    </div>
    
    <!-- Gauge Container -->
    <div class="relative h-28 flex items-end justify-center mb-2">
      <!-- Background Arc -->
      <div class="absolute bottom-0 w-48 h-24 overflow-hidden">
        <div class="w-48 h-48 rounded-full border-8 border-slate-700"></div>
      </div>
      
      <!-- Colored Arc Overlay -->
      <div class="absolute bottom-0 w-48 h-24 overflow-hidden">
        <div 
          class="w-48 h-48 rounded-full border-8 border-transparent"
          style="background: conic-gradient(from 180deg, #22c55e 0%, #84cc16 25%, #eab308 50%, #f97316 75%, #ef4444 100%); -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 8px), black calc(100% - 8px)); mask: radial-gradient(farthest-side, transparent calc(100% - 8px), black calc(100% - 8px));"
        ></div>
      </div>
      
      <!-- Needle -->
      <div 
        class="absolute bottom-0 origin-bottom transition-transform duration-700 ease-out"
        :style="{ transform: `rotate(${gaugeRotation}deg)` }"
      >
        <div class="w-1.5 h-20 bg-gradient-to-t from-white to-slate-400 rounded-full shadow-lg"></div>
      </div>
      
      <!-- Center Point -->
      <div class="absolute bottom-0 w-5 h-5 bg-white rounded-full shadow-lg border-2 border-slate-800"></div>
    </div>
    
    <!-- Labels -->
    <div class="flex justify-between px-2 text-xs text-slate-500">
      <span class="text-green-500">Seguro</span>
      <span>Neutro</span>
      <span class="text-red-500">Perigo</span>
    </div>
    
    <!-- Risk Description -->
    <div class="mt-4 p-3 rounded-xl" :class="riskPercentage < 50 ? 'bg-green-900/20' : 'bg-red-900/20'">
      <p class="text-sm font-medium" :class="riskTextColor">
        {{ riskDescription }}
      </p>
    </div>
    
    <!-- Progress Bar -->
    <div class="mt-4 h-3 bg-slate-700 rounded-full overflow-hidden">
      <div 
        class="h-full rounded-full transition-all duration-700 bg-gradient-to-r"
        :class="riskColor"
        :style="{ width: `${riskPercentage}%` }"
      ></div>
    </div>
    
    <!-- Interpretation -->
    <div class="mt-4 text-xs text-slate-500">
      <p v-if="riskPercentage < 30">
        ✅ A cada <strong class="text-green-400">{{ Math.round(100 / (riskPercentage || 1)) }}</strong> jogadas, você perde aproximadamente <strong class="text-red-400">1</strong>.
      </p>
      <p v-else-if="riskPercentage < 70">
        ⚠️ A cada <strong class="text-yellow-400">{{ Math.round(100 / riskPercentage) }}</strong> jogadas, você perde aproximadamente <strong class="text-red-400">1</strong>.
      </p>
      <p v-else>
        🚨 A cada <strong class="text-red-400">{{ Math.round(100 / riskPercentage) }}</strong> jogadas, você perde aproximadamente <strong class="text-red-400">1</strong>. Muito arriscado!
      </p>
    </div>
  </div>
</template>
