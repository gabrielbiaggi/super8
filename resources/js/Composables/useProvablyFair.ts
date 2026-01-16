import { ref, computed } from 'vue';

/**
 * Provably Fair Generator
 * 
 * Replica o algoritmo usado pela Stake para determinar posições de bombas.
 * Permite testar estratégias com o MESMO sistema criptográfico do jogo real.
 */
export function useProvablyFair() {
  const serverSeed = ref<string>('');
  const serverSeedHash = ref<string>('');
  const clientSeed = ref<string>('super8-test');
  const nonce = ref<number>(0);
  const minePositions = ref<number[]>([]);
  const isRevealed = ref<boolean>(false);
  const isGenerating = ref<boolean>(false);

  /**
   * Gera um novo server_seed e calcula seu hash SHA-256
   */
  async function generateNewGame(): Promise<string> {
    isGenerating.value = true;
    isRevealed.value = false;
    minePositions.value = [];
    
    // Gerar 32 bytes aleatórios para o server_seed
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    serverSeed.value = Array.from(randomBytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Calcular SHA-256 do server_seed
    const encoder = new TextEncoder();
    const data = encoder.encode(serverSeed.value);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    serverSeedHash.value = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    nonce.value++;
    isGenerating.value = false;
    
    return serverSeedHash.value;
  }

  /**
   * Calcula as posições das bombas usando HMAC-SHA512
   * Mesmo algoritmo da Stake
   */
  async function calculateMinePositions(minesCount: number): Promise<number[]> {
    if (!serverSeed.value) {
      await generateNewGame();
    }
    
    const message = `${clientSeed.value}:${nonce.value}:0`;
    
    // Calcular HMAC-SHA512
    const encoder = new TextEncoder();
    const keyData = encoder.encode(serverSeed.value);
    const msgData = encoder.encode(message);
    
    const key = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-512' },
      false,
      ['sign']
    );
    
    const signature = await crypto.subtle.sign('HMAC', key, msgData);
    const hashHex = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Converter hash em posições de bombas (algoritmo Stake)
    const positions: number[] = [];
    let cursor = 0;
    
    while (positions.length < minesCount && cursor < hashHex.length - 8) {
      // Pegar 8 caracteres hex (32 bits)
      const chunk = hashHex.substring(cursor, cursor + 8);
      const value = parseInt(chunk, 16);
      
      // Converter para posição 0-24
      const position = value % 25;
      
      // Evitar duplicatas
      if (!positions.includes(position)) {
        positions.push(position);
      }
      
      cursor += 8;
    }
    
    // Se não tiver posições suficientes, completar aleatoriamente
    while (positions.length < minesCount) {
      const pos = Math.floor(Math.random() * 25);
      if (!positions.includes(pos)) {
        positions.push(pos);
      }
    }
    
    minePositions.value = positions;
    return positions;
  }

  /**
   * Revela o server_seed e as posições das bombas
   */
  function revealGame(): { serverSeed: string; positions: number[] } {
    isRevealed.value = true;
    return {
      serverSeed: serverSeed.value,
      positions: minePositions.value
    };
  }

  /**
   * Verifica se uma jogada é segura
   */
  function isTileSafe(index: number): boolean | null {
    if (!isRevealed.value) return null; // Não revelado ainda
    return !minePositions.value.includes(index);
  }

  /**
   * Reseta o jogo
   */
  function resetGame() {
    serverSeed.value = '';
    serverSeedHash.value = '';
    minePositions.value = [];
    isRevealed.value = false;
  }

  return {
    // State
    serverSeedHash,
    clientSeed,
    nonce,
    minePositions,
    isRevealed,
    isGenerating,
    
    // Actions
    generateNewGame,
    calculateMinePositions,
    revealGame,
    isTileSafe,
    resetGame,
    
    // Computed
    hasSeed: computed(() => !!serverSeed.value),
  };
}
