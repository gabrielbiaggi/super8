(function() {
  'use strict';

  // Configuracao WebSocket para seu servidor Laravel Reverb
  const WS_URL = 'ws://localhost:8080/app/super8';
  const API_URL = 'http://localhost:8000/api/mines/state';
  
  let socket = null;
  let reconnectAttempts = 0;
  let useWebSocket = true;

  // Seletores DOM do Mines (VOCE VAI CONFIRMAR ESTES QUANDO LOGADO)
  const SELECTORS = {
    grid: '[data-testid="mines-grid"], .mines-game-grid, [class*="MinesGame"], [class*="game-grid"]',
    tile: '[data-testid="mine-tile"], .mine-tile, [class*="Tile"], [class*="tile"]',
    minesCount: '[data-testid="mines-count"], .mines-count-selector input, input[name="minesCount"]',
    multiplier: '[data-testid="multiplier"], .multiplier-display, [class*="multiplier"]',
    betAmount: '[data-testid="bet-amount"], input[name="betAmount"], [class*="bet-amount"] input',
    cashoutBtn: '[data-testid="cashout"], button:contains("Retirar"), [class*="cashout"]',
    gameActive: '[data-testid="game-active"], .game-in-progress, [class*="game-active"]'
  };

  function connectWebSocket() {
    try {
      socket = new WebSocket(WS_URL);
      
      socket.onopen = () => {
        console.log('[Super8] Conectado ao servidor WebSocket');
        reconnectAttempts = 0;
        startObserver();
      };

      socket.onclose = () => {
        console.log('[Super8] Desconectado, reconectando...');
        if (reconnectAttempts < 5) {
          reconnectAttempts++;
          setTimeout(connectWebSocket, 2000 * reconnectAttempts);
        } else {
          console.log('[Super8] Usando fallback HTTP');
          useWebSocket = false;
          startObserver();
        }
      };

      socket.onerror = (err) => {
        console.error('[Super8] Erro WebSocket:', err);
        useWebSocket = false;
      };
    } catch (e) {
      console.error('[Super8] Falha ao conectar WebSocket:', e);
      useWebSocket = false;
      startObserver();
    }
  }

  function extractGridState() {
    const grid = document.querySelector(SELECTORS.grid);
    if (!grid) return null;

    const tiles = grid.querySelectorAll(SELECTORS.tile);
    const state = {
      timestamp: Date.now(),
      tiles: [],
      minesCount: parseInt(document.querySelector(SELECTORS.minesCount)?.value || '3'),
      multiplier: parseFloat(document.querySelector(SELECTORS.multiplier)?.textContent?.replace(/[^0-9.]/g, '') || '1'),
      betAmount: parseFloat(document.querySelector(SELECTORS.betAmount)?.value || '0'),
      isActive: !!document.querySelector(SELECTORS.gameActive),
      domSnapshot: grid.outerHTML
    };

    tiles.forEach((tile, index) => {
      const classes = tile.className;
      const dataAttrs = { ...tile.dataset };
      const styles = window.getComputedStyle(tile);
      
      state.tiles.push({
        index,
        row: Math.floor(index / 5),
        col: index % 5,
        isRevealed: classes.includes('revealed') || 
                    classes.includes('open') || 
                    classes.includes('clicked') ||
                    dataAttrs.revealed === 'true' ||
                    dataAttrs.state === 'revealed',
        isGem: classes.includes('gem') || 
               classes.includes('diamond') || 
               classes.includes('safe') ||
               tile.querySelector('svg[class*="gem"]') !== null ||
               tile.querySelector('[class*="diamond"]') !== null,
        isMine: classes.includes('mine') || 
                classes.includes('bomb') || 
                classes.includes('exploded') ||
                tile.querySelector('svg[class*="mine"]') !== null ||
                tile.querySelector('[class*="bomb"]') !== null,
        isClickable: !tile.disabled && 
                     tile.getAttribute('aria-disabled') !== 'true' &&
                     styles.pointerEvents !== 'none',
        className: classes,
        dataAttributes: dataAttrs
      });
    });

    return state;
  }

  function sendState(state) {
    if (!state) return;

    if (useWebSocket && socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'GAME_STATE_UPDATE',
        payload: state
      }));
    } else {
      // Fallback para HTTP
      fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(state)
      }).catch(err => console.error('[Super8] Erro HTTP:', err));
    }
  }

  function startObserver() {
    // Observer para mudancas no grid (READ-ONLY, nao modifica nada)
    const observer = new MutationObserver(() => {
      // Debounce para nao enviar muitas mensagens
      clearTimeout(window._minesDebounce);
      window._minesDebounce = setTimeout(() => {
        const state = extractGridState();
        sendState(state);
      }, 100);
    });

    // Observa o body esperando o grid carregar
    const waitForGrid = setInterval(() => {
      const grid = document.querySelector(SELECTORS.grid);
      if (grid) {
        clearInterval(waitForGrid);
        observer.observe(grid, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'data-revealed', 'disabled', 'data-state', 'aria-disabled']
        });
        console.log('[Super8] Observando grid');
        sendState(extractGridState()); // Estado inicial
      }
    }, 500);

    // Timeout para parar de procurar depois de 30 segundos
    setTimeout(() => {
      clearInterval(waitForGrid);
      if (!document.querySelector(SELECTORS.grid)) {
        console.log('[Super8] Grid não encontrado após 30s');
      }
    }, 30000);
  }

  // Expoe funcao de debug no console
  window.Super8Debug = {
    getState: extractGridState,
    getSelectors: () => SELECTORS,
    testConnection: () => {
      const state = extractGridState();
      console.log('Estado atual:', state);
      if (state) sendState(state);
      return state;
    },
    findElements: () => {
      console.log('=== SUPER8 DOM INSPECTOR ===');
      
      const grids = document.querySelectorAll('[class*="grid"], [class*="Grid"], [class*="mines"], [class*="Mines"]');
      console.log('Possíveis grids:', grids);
      
      const tiles = document.querySelectorAll('[class*="tile"], [class*="Tile"], [class*="cell"], [class*="Cell"]');
      console.log('Possíveis tiles:', tiles);
      
      const inputs = document.querySelectorAll('input[type="number"], input[type="text"]');
      console.log('Inputs encontrados:', inputs);
      
      const allClasses = new Set();
      document.querySelectorAll('*').forEach(el => {
        el.classList.forEach(c => {
          if (c.toLowerCase().includes('mine') || c.toLowerCase().includes('game') || c.toLowerCase().includes('tile')) {
            allClasses.add(c);
          }
        });
      });
      console.log('Classes relevantes:', [...allClasses]);
      
      return { grids, tiles, inputs, allClasses: [...allClasses] };
    }
  };

  // Inicializa
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', connectWebSocket);
  } else {
    connectWebSocket();
  }

  console.log('[Super8] Content script carregado. Use Super8Debug.findElements() para debug.');
})();
