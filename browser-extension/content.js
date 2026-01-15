(function() {
  'use strict';

  // Configuração
  const WS_URL = 'ws://localhost:8080/app/super8';
  const API_URL = 'http://localhost:8000/api/mines/state';
  
  let socket = null;
  let useWebSocket = true;

  // Seletores Inteligentes (Tentativa de cobrir Stake Originals e Hacksaw)
  const STRATEGIES = {
    ORIGINALS: {
      name: 'Stake Originals (DOM)',
      grid: '[data-test="mines-grid"], .mines-game-grid',
      tile: 'button[data-test^="tile-"], .mine-tile',
      minesCount: '[data-test="mines-count-input"] input, input[name="mines"]',
      betBtn: '[data-test="bet-button"], button:contains("Apostar")',
      multiplier: '[data-test="multiplier-value"]',
    },
    HACKSAW: {
      name: 'Hacksaw Gaming (Canvas)',
      grid: 'canvas#webgl', // Canvas único
      tile: null, // Não existe no DOM
      betBtn: '#PlaceBetBtn', // Botão externo ao canvas
      minesCount: '.TabButton, li[class*="TabGroup__item"]',
      multiplier: '#WinAmountStandalone', // Lucro visível fora
    }
  };

  let currentStrategy = null;

  function detectGameVersion() {
    if (document.querySelector(STRATEGIES.ORIGINALS.grid)) {
      return STRATEGIES.ORIGINALS;
    }
    if (document.querySelector(STRATEGIES.HACKSAW.grid)) {
      return STRATEGIES.HACKSAW;
    }
    return null;
  }

  function connectWebSocket() {
    try {
      socket = new WebSocket(WS_URL);
      socket.onopen = () => {
        console.log('[Super8] Conectado ao servidor WebSocket Local');
        startObserver();
      };
      socket.onerror = (err) => {
        console.warn('[Super8] Erro WebSocket (usando fallback HTTP):', err);
        useWebSocket = false;
        startObserver();
      };
    } catch (e) {
      console.error('[Super8] Falha crítica na conexão:', e);
    }
  }

  function extractState() {
    if (!currentStrategy) {
      currentStrategy = detectGameVersion();
      if (currentStrategy) {
        console.log(`[Super8] Jogo detectado: ${currentStrategy.name}`);
      }
      return null;
    }

    // Se for Hacksaw (Canvas), retornamos apenas metadados disponíveis
    if (currentStrategy.name.includes('Canvas')) {
      return {
        timestamp: Date.now(),
        provider: 'Hacksaw',
        isCanvas: true,
        // Tenta ler valores externos ao canvas
        minesCount: parseInt(document.querySelector('.TabButton--selected')?.innerText || '3'),
        multiplier: 1.0, // Difícil ler sem OCR ou socket interception
        isActive: !!document.querySelector('#CollectBtn:not([style*="display: none"])')
      };
    }

    // Lógica para Stake Originals (DOM)
    const grid = document.querySelector(currentStrategy.grid);
    if (!grid) return null;

    const tiles = Array.from(grid.querySelectorAll(currentStrategy.tile));
    const minesInput = document.querySelector(currentStrategy.minesCount);
    
    return {
      timestamp: Date.now(),
      provider: 'StakeOriginals',
      isCanvas: false,
      minesCount: minesInput ? parseInt(minesInput.value) : 3,
      isActive: !!document.querySelector('[data-test="cashout-button"]'),
      tiles: tiles.map((tile, i) => ({
        index: i,
        isRevealed: tile.disabled || tile.hasAttribute('data-revealed'),
        isGem: tile.innerHTML.includes('gem') || tile.className.includes('gem'),
        isMine: tile.innerHTML.includes('mine') || tile.className.includes('mine')
      }))
    };
  }

  function sendState(state) {
    if (!state) return;
    
    // Envia para o background.js (que pode repassar para popup ou servidor)
    chrome.runtime.sendMessage({ type: 'GAME_STATE', payload: state });

    if (useWebSocket && socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'GAME_STATE_UPDATE', payload: state }));
    }
  }

  function startObserver() {
    // Observer leve para detectar mudanças no DOM
    const observer = new MutationObserver(() => {
      clearTimeout(window._super8Debounce);
      window._super8Debounce = setTimeout(() => {
        const state = extractState();
        if (state) sendState(state);
      }, 200);
    });

    observer.observe(document.body, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'class', 'value', 'data-test'] 
    });
    
    console.log('[Super8] Observador iniciado.');
  }

  // Debug API
  window.Super8Debug = {
    detect: detectGameVersion,
    getState: extractState,
    forceConnect: connectWebSocket
  };

  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', connectWebSocket);
  } else {
    connectWebSocket();
  }

})();
