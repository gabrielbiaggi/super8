(function() {
  'use strict';

  // Configuração
  const WS_URL = 'ws://localhost:9999/app/super8-local-key';
  const API_URL = 'http://localhost:8002/api/mines/state';
  
  let socket = null;
  let useWebSocket = true;

  // Logger
  const log = (msg, ...args) => console.log(`[Super8] ${msg}`, ...args);
  log('Iniciando script em:', window.location.href);

  // Seletores Inteligentes (Tentativa de cobrir Stake Originals e Hacksaw)
  const STRATEGIES = {
    ORIGINALS: {
      name: 'Stake Originals (DOM)',
      grid: '[data-test="mines-grid"], .mines-game-grid, .grid-container',
      tile: 'button[data-test^="tile-"], .mine-tile, button[data-testid^="tile"]',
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
        log(`[Super8] Jogo detectado: ${currentStrategy.name}`);
      } else if (window.location.href.includes('mines')) {
        // Fallback por URL: assume que está no jogo mesmo sem DOM pronto
         return {
          timestamp: Date.now(),
          provider: 'StakeOriginals', // Assumption
          isCanvas: false,
          minesCount: 3,
          isActive: true,
          tiles: Array(25).fill().map((_, i) => ({ index: i, isRevealed: false, isGem: false, isMine: false }))
        };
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
        if (state) {
          sendState(state);
        } else {
          // Heartbeat para UI saber que script está ativo
          chrome.runtime.sendMessage({ type: 'HEARTBEAT' });
        }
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

  // Handler de Mensagens Explicito
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'FORCE_DETECT') {
      log('Forçando detecção manual...');
      const state = extractState();
      if (state) {
        log('Jogo encontrado manualmente!');
        sendState(state);
        sendResponse({ success: true, state });
      } else {
        log('Jogo NÃO encontrado manualmente. Tentando deep scan...');
        // Tentativa de Deep Scan em IFrames ou ShadowRealms
        const deepState = deepScan(); 
        if(deepState) {
           sendState(deepState);
           sendResponse({ success: true, state: deepState });
        } else {
           sendResponse({ success: false });
        }
      }
      return true; // Mantém canal aberto para resposta assíncrona se precisar
    }
  });

  function deepScan() {
    // Procura por qualquer elemento que pareça uma tile de mines
    const possibleTiles = document.querySelectorAll('button, div[role="button"]');
    for (let el of possibleTiles) {
      if (el.innerHTML.includes('svg') && el.className.includes('tile')) {
         // Candidato forte
         return {
            timestamp: Date.now(),
            provider: 'Generic/DeepScan',
            minesCount: 3, // Fallback
            isActive: true,
            tiles: [] // TODO: Implementar parser genérico
         };
      }
    }
    return null;
  }

  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { setTimeout(connectWebSocket, 1000); });
  } else {
    setTimeout(connectWebSocket, 1000);
  }

})();
