<script setup lang="ts">
import { ref } from 'vue';
import { useProvablyFair } from '@/Composables/useProvablyFair';

interface Props {
  minesCount: number;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'mines-calculated', positions: number[]): void;
  (e: 'game-revealed', data: { serverSeed: string; positions: number[] }): void;
  (e: 'game-reset'): void;
}>();

const {
  serverSeedHash,
  clientSeed,
  nonce,
  minePositions,
  isRevealed,
  isGenerating,
  hasSeed,
  generateNewGame,
  calculateMinePositions,
  revealGame,
  resetGame,
} = useProvablyFair();

async function handleGenerate() {
  await generateNewGame();
  const positions = await calculateMinePositions(props.minesCount);
  emit('mines-calculated', positions);
}

function handleReveal() {
  const data = revealGame();
  emit('game-revealed', data);
}

function handleReset() {
  resetGame();
  emit('game-reset');
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}
</script>

<template>
  <div class="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
    <div class="flex items-center gap-3 mb-6">
      <div class="p-2 bg-purple-500/20 rounded-lg">
        <svg class="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>
      <div>
        <h3 class="text-lg font-bold text-white">🎲 Provably Fair Simulator</h3>
        <p class="text-xs text-slate-400">Teste com o mesmo algoritmo da Stake</p>
      </div>
    </div>

    <!-- Server Seed Hash -->
    <div class="mb-4">
      <label class="block text-xs text-slate-400 mb-1">Hash do Server Seed (SHA-256)</label>
      <div class="flex gap-2">
        <input 
          type="text" 
          :value="serverSeedHash || 'Clique em Gerar Novo Jogo'"
          readonly
          class="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 font-mono"
        />
        <button 
          v-if="serverSeedHash"
          @click="copyToClipboard(serverSeedHash)"
          class="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs text-slate-300 transition-colors"
        >
          📋
        </button>
      </div>
      <p class="text-xs text-slate-500 mt-1">
        ⚠️ Este hash é calculado ANTES do jogo. Você não pode ver as bombas ainda.
      </p>
    </div>

    <!-- Client Seed -->
    <div class="mb-4">
      <label class="block text-xs text-slate-400 mb-1">Client Seed (você define)</label>
      <input 
        v-model="clientSeed"
        type="text"
        placeholder="Seu seed personalizado"
        class="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
      />
    </div>

    <!-- Nonce -->
    <div class="mb-6 flex items-center gap-4">
      <div>
        <label class="block text-xs text-slate-400 mb-1">Nonce</label>
        <span class="text-lg font-bold text-white">{{ nonce }}</span>
      </div>
      <div class="flex-1 h-px bg-slate-700"></div>
      <div>
        <label class="block text-xs text-slate-400 mb-1">Bombas</label>
        <span class="text-lg font-bold text-red-400">{{ minesCount }}</span>
      </div>
    </div>

    <!-- Actions -->
    <div class="flex gap-3 mb-6">
      <button
        @click="handleGenerate"
        :disabled="isGenerating"
        class="flex-1 py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 rounded-xl text-white font-semibold transition-all"
      >
        {{ isGenerating ? '⏳ Gerando...' : '🎲 Gerar Novo Jogo' }}
      </button>
      
      <button
        v-if="hasSeed && !isRevealed"
        @click="handleReveal"
        class="py-3 px-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 rounded-xl text-white font-semibold transition-all"
      >
        👁️ Revelar Bombas
      </button>
      
      <button
        v-if="isRevealed"
        @click="handleReset"
        class="py-3 px-4 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-semibold transition-all"
      >
        🔄 Resetar
      </button>
    </div>

    <!-- Revealed Positions -->
    <div v-if="isRevealed && minePositions.length > 0" class="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
      <h4 class="text-sm font-bold text-red-400 mb-2">💣 Posições das Bombas Reveladas</h4>
      <div class="flex flex-wrap gap-2">
        <span 
          v-for="pos in minePositions" 
          :key="pos"
          class="px-3 py-1 bg-red-500/20 border border-red-500/40 rounded-lg text-red-300 font-mono text-sm"
        >
          {{ pos + 1 }}
        </span>
      </div>
      <p class="text-xs text-slate-400 mt-3">
        Grid: posições 1-25 (linha por linha, esquerda para direita)
      </p>
    </div>

    <!-- How it works -->
    <div class="mt-6 p-4 bg-slate-900/30 rounded-xl">
      <h4 class="text-xs font-bold text-slate-400 mb-2">📚 Como Funciona</h4>
      <ol class="text-xs text-slate-500 space-y-1 list-decimal list-inside">
        <li>Clique em "Gerar Novo Jogo" - um server_seed secreto é criado</li>
        <li>Você vê apenas o HASH (impossível reverter)</li>
        <li>Jogue sua estratégia no grid de simulação</li>
        <li>Clique em "Revelar Bombas" para ver onde estavam</li>
        <li>Verifique se o hash corresponde ao seed revelado</li>
      </ol>
    </div>
  </div>
</template>
