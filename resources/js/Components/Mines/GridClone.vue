<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  virtualMoves: number[];
  dryRunMode: boolean;
  minesCount: number;
  probability: number;
  heatmap?: Map<number, number>;
  revealedMines?: number[]; // Posições das bombas reveladas (Provably Fair)
}

const props = withDefaults(defineProps<Props>(), {
  revealedMines: () => []
});

const emit = defineEmits<{
  (e: 'tile-click', index: number): void;
}>();

// Generate 5x5 grid
const tiles = computed(() => {
  const grid = [];
  for (let i = 0; i < 25; i++) {
    grid.push({
      index: i,
      row: Math.floor(i / 5),
      col: i % 5,
      isVirtual: props.virtualMoves.includes(i),
      isMine: props.revealedMines.includes(i)
    });
  }
  return grid;
});

function getSafety(index: number) {
  if (props.heatmap && props.heatmap.has(index)) {
    return props.heatmap.get(index) || 0;
  }
  return props.probability;
}

function handleClick(index: number) {
  emit('tile-click', index);
}

function getTileColor(tile: { index: number; isVirtual: boolean; isMine: boolean }) {
  // Bomba revelada
  if (tile.isMine) {
    return 'bg-gradient-to-br from-red-600 to-red-900 ring-2 ring-red-500 ring-offset-2 ring-offset-slate-900 animate-pulse';
  }
  
  // Seleção do usuário
  if (tile.isVirtual) {
    // Se selecionou uma bomba, mostrar como erro
    if (props.revealedMines.includes(tile.index)) {
      return 'bg-gradient-to-br from-red-600 to-red-900 ring-2 ring-red-400';
    }
    return 'bg-gradient-to-br from-yellow-500 to-orange-500 ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-900';
  }
  
  // Heatmap coloring
  if (props.heatmap && props.heatmap.size > 0) {
    const safety = getSafety(tile.index);
    if (safety >= 0.9) return 'bg-gradient-to-br from-green-600/80 to-green-800/80 border border-green-500/30';
    if (safety >= 0.7) return 'bg-gradient-to-br from-emerald-600/50 to-emerald-800/50';
    if (safety >= 0.5) return 'bg-gradient-to-br from-yellow-600/40 to-yellow-800/40';
    if (safety >= 0.3) return 'bg-gradient-to-br from-orange-600/40 to-orange-800/40';
    return 'bg-gradient-to-br from-red-600/30 to-red-900/30 border border-red-500/20';
  }

  return 'bg-gradient-to-br from-slate-700 to-slate-800 hover:from-slate-600 hover:to-slate-700';
}
</script>

<template>
  <div class="grid grid-cols-5 gap-2 aspect-square">
    <button
      v-for="tile in tiles"
      :key="tile.index"
      @click="handleClick(tile.index)"
      :class="[
        getTileColor(tile),
        dryRunMode ? 'cursor-pointer transform hover:scale-105' : 'cursor-default',
        'aspect-square rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg relative overflow-hidden'
      ]"
      :disabled="!dryRunMode || tile.isMine"
    >
      <div class="text-center z-10">
        <!-- Bomba revelada -->
        <span v-if="tile.isMine" class="text-3xl">💣</span>
        <!-- Seleção do usuário (gem) -->
        <span v-else-if="tile.isVirtual" class="text-2xl">💎</span>
        <!-- Probabilidade -->
        <span v-else-if="dryRunMode || (heatmap && heatmap.size > 0)" class="text-xs font-bold" 
              :class="getSafety(tile.index) > 0.7 ? 'text-green-300' : 'text-slate-300'">
          {{ (getSafety(tile.index) * 100).toFixed(0) }}%
        </span>
        <!-- Default -->
        <span v-else class="text-slate-600 text-lg">?</span>
      </div>
      
      <!-- Visual Heat Indicator -->
      <div v-if="!tile.isVirtual && !tile.isMine && heatmap && heatmap.has(tile.index)" 
           class="absolute bottom-0 left-0 h-1 bg-current opacity-50"
           :style="{ width: (getSafety(tile.index) * 100) + '%', color: getSafety(tile.index) > 0.8 ? '#4ade80' : '#f87171' }">
      </div>
    </button>
  </div>
  
  <!-- Legend -->
  <div class="mt-4 flex items-center justify-center gap-4 text-xs text-slate-400 flex-wrap">
    <div class="flex items-center gap-1">
      <span class="w-4 h-4 rounded bg-gradient-to-br from-yellow-500 to-orange-500"></span>
      <span>Sua seleção</span>
    </div>
    <div v-if="revealedMines.length > 0" class="flex items-center gap-1">
      <span class="w-4 h-4 rounded bg-gradient-to-br from-red-600 to-red-900"></span>
      <span>Bomba 💣</span>
    </div>
    <div class="flex items-center gap-1">
      <span class="w-4 h-4 rounded bg-gradient-to-br from-green-600 to-green-800"></span>
      <span>Seguro (90%+)</span>
    </div>
  </div>
</template>
