<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  virtualMoves: number[];
  dryRunMode: boolean;
  minesCount: number;
  probability: number;
}

const props = defineProps<Props>();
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
      isVirtual: props.virtualMoves.includes(i)
    });
  }
  return grid;
});

const probabilityPerTile = computed(() => {
  return (props.probability * 100).toFixed(1);
});

function handleClick(index: number) {
  emit('tile-click', index);
}

function getTileColor(tile: { index: number; isVirtual: boolean }) {
  if (tile.isVirtual) {
    return 'bg-gradient-to-br from-yellow-500 to-orange-500 ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-900';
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
        'aspect-square rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg'
      ]"
      :disabled="!dryRunMode"
    >
      <div class="text-center">
        <span v-if="tile.isVirtual" class="text-2xl">💎</span>
        <span v-else-if="dryRunMode" class="text-xs text-slate-500 opacity-60">
          {{ probabilityPerTile }}%
        </span>
        <span v-else class="text-slate-600 text-lg">?</span>
      </div>
    </button>
  </div>
  
  <!-- Legend -->
  <div v-if="dryRunMode" class="mt-4 flex items-center justify-center gap-4 text-xs text-slate-400">
    <div class="flex items-center gap-1">
      <span class="w-4 h-4 rounded bg-gradient-to-br from-yellow-500 to-orange-500"></span>
      <span>Movimento virtual</span>
    </div>
    <div class="flex items-center gap-1">
      <span class="w-4 h-4 rounded bg-gradient-to-br from-slate-700 to-slate-800"></span>
      <span>Não revelado</span>
    </div>
  </div>
</template>
