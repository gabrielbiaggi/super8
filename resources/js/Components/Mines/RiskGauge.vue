<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  riskPercentage: number;
}

const props = defineProps<Props>();

const riskLevel = computed(() => {
  if (props.riskPercentage < 30) return 'LOW';
  if (props.riskPercentage < 60) return 'MEDIUM';
  return 'HIGH';
});

const riskColor = computed(() => {
  if (props.riskPercentage < 30) return 'from-green-500 to-emerald-500';
  if (props.riskPercentage < 60) return 'from-yellow-500 to-orange-500';
  return 'from-red-500 to-rose-500';
});

const riskTextColor = computed(() => {
  if (props.riskPercentage < 30) return 'text-green-400';
  if (props.riskPercentage < 60) return 'text-yellow-400';
  return 'text-red-400';
});

const riskEmoji = computed(() => {
  if (props.riskPercentage < 30) return '🟢';
  if (props.riskPercentage < 60) return '🟡';
  return '🔴';
});

const gaugeRotation = computed(() => {
  // Convert percentage to rotation (-90 to 90 degrees)
  return -90 + (props.riskPercentage * 1.8);
});
</script>

<template>
  <div class="p-4 rounded-xl bg-slate-800/30">
    <h3 class="text-sm font-semibold text-white mb-4 flex items-center gap-2">
      {{ riskEmoji }} Medidor de Risco
    </h3>
    
    <!-- Gauge Container -->
    <div class="relative h-24 flex items-end justify-center">
      <!-- Background Arc -->
      <div class="absolute bottom-0 w-40 h-20 overflow-hidden">
        <div class="w-40 h-40 rounded-full border-8 border-slate-700"></div>
      </div>
      
      <!-- Colored Arc Overlay -->
      <div class="absolute bottom-0 w-40 h-20 overflow-hidden">
        <div 
          class="w-40 h-40 rounded-full border-8 border-transparent"
          :class="`border-b-green-500 border-l-yellow-500 border-r-red-500`"
          style="transform: rotate(45deg);"
        ></div>
      </div>
      
      <!-- Needle -->
      <div 
        class="absolute bottom-0 origin-bottom transition-transform duration-500 ease-out"
        :style="{ transform: `rotate(${gaugeRotation}deg)` }"
      >
        <div class="w-1 h-16 bg-gradient-to-t from-white to-slate-400 rounded-full shadow-lg"></div>
      </div>
      
      <!-- Center Point -->
      <div class="absolute bottom-0 w-4 h-4 bg-white rounded-full shadow-lg"></div>
    </div>
    
    <!-- Labels -->
    <div class="flex justify-between mt-2 text-xs text-slate-500">
      <span>0%</span>
      <span>50%</span>
      <span>100%</span>
    </div>
    
    <!-- Current Value -->
    <div class="text-center mt-4">
      <p 
        class="text-3xl font-black"
        :class="riskTextColor"
      >
        {{ riskPercentage.toFixed(1) }}%
      </p>
      <p class="text-xs text-slate-500 mt-1">
        Risco {{ riskLevel === 'LOW' ? 'Baixo' : riskLevel === 'MEDIUM' ? 'Médio' : 'Alto' }}
      </p>
    </div>
    
    <!-- Progress Bar Alternative -->
    <div class="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
      <div 
        class="h-full rounded-full transition-all duration-500 bg-gradient-to-r"
        :class="riskColor"
        :style="{ width: `${riskPercentage}%` }"
      ></div>
    </div>
  </div>
</template>
