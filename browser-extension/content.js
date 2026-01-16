(function() {
  'use strict';

  try {
      // Configuração
      const WS_URL = 'ws://localhost:9999/app/super8-local-key';
      const API_URL = 'http://localhost:8002/api/mines/state';
      
      let socket = null;
      let useWebSocket = true;
      let isContextInvalid = false; // Kill switch global

      // Logger Seguro
      const log = (msg, ...args) => {
        try { console.log(`[Super8] ${msg}`, ...args); } catch(e) {}
      };
      
      // PROVA DE VIDA VISUAL
      alert("SUPER8: VERSÃO V3 CARREGADA! SE VOCE VE ISSO, O ARQUIVO NOVO ESTA RODANDO.");
      log('Iniciando script v3 (Bulletproof) em:', window.location.href);

      // Seletores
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
          grid: 'canvas#webgl',
          tile: null,
          minesCount: '.TabButton, li[class*="TabGroup__item"]',
        }
      };

      let currentStrategy = null;

      function checkContext() {
        if (isContextInvalid) return false;
        try {
          if (!chrome || !chrome.runtime || !chrome.runtime.id) {
             throw new Error('Contexto inválido ou ausente');
          }
          return true;
        } catch (e) {
          isContextInvalid = true;
          log('Contexto detectado como inválido em checkContext:', e.message);
          // Tenta limpar observer se possível
          try { if (window._super8Observer) window._super8Observer.disconnect(); } catch (err) {}
          return false;
        }
      }

      function detectGameVersion() {
        if (document.querySelector(STRATEGIES.ORIGINALS.grid)) return STRATEGIES.ORIGINALS;
        if (document.querySelector(STRATEGIES.HACKSAW.grid)) return STRATEGIES.HACKSAW;
        return null;
      }

      function connectWebSocket() {
        if (!checkContext()) return; 
        try {
          socket = new WebSocket(WS_URL);
          socket.onopen = () => {
            log('Conectado ao servidor WebSocket Local');
            startObserver();
          };
          socket.onerror = (err) => {
            log('Erro WebSocket (usando fallback HTTP)');
            useWebSocket = false;
            startObserver();
          };
        } catch (e) {
          log('Falha crítica na conexão:', e);
        }
      }

      function extractState() {
        if (!currentStrategy) {
          currentStrategy = detectGameVersion();
          if (currentStrategy) {
            log(`Jogo detectado: ${currentStrategy.name}`);
          } else if (window.location.href.includes('mines')) {
             return {
              timestamp: Date.now(),
              provider: 'StakeOriginals',
              isCanvas: false,
              minesCount: 3,
              isActive: true,
              tiles: Array(25).fill().map((_, i) => ({ index: i, isRevealed: false, isGem: false, isMine: false }))
            };
          }
          return null;
        }

        if (currentStrategy.name.includes('Canvas')) {
          return {
            timestamp: Date.now(),
            provider: 'Hacksaw',
            isCanvas: true,
            minesCount: 3,
            isActive: true
          };
        }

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
        if (!checkContext()) return;

        try {
          chrome.runtime.sendMessage({ type: 'GAME_STATE', payload: state }, (res) => {
            if (chrome.runtime.lastError) { /* ignore */ }
          });
        } catch (e) {
          isContextInvalid = true;
          log('Erro ao enviar mensagem:', e.message);
        }

        if (useWebSocket && socket?.readyState === WebSocket.OPEN) {
          try {
            socket.send(JSON.stringify({ type: 'GAME_STATE_UPDATE', payload: state }));
          } catch(e) {}
        }
      }

      function startObserver() {
        if (!checkContext()) return;

        const observer = new MutationObserver(() => {
          if (!checkContext()) {
            try { observer.disconnect(); } catch(e){}
            return;
          }

          clearTimeout(window._super8Debounce);
          window._super8Debounce = setTimeout(() => {
            if (!checkContext()) return;
            
            try {
              const state = extractState();
              if (state) {
                sendState(state);
              } else {
                 try {
                   chrome.runtime.sendMessage({ type: 'HEARTBEAT' }, (res) => {
                     if (chrome.runtime.lastError) { /* ignore */ }
                   });
                 } catch (e) { isContextInvalid = true; }
              }
            } catch (err) {
              log('Erro no loop:', err);
            }
          }, 200);
        });
        
        window._super8Observer = observer;

        try {
          observer.observe(document.body, { 
            childList: true, 
            subtree: true,
            attributes: true, 
            attributeFilter: ['disabled', 'class', 'value', 'data-test'] 
          });
          log('Observador iniciado (v3).');
        } catch (e) {
          log('Falha no observe:', e);
        }
      }

      // Safe Listener
      try {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
          if (!checkContext()) return;
          
          if (request.type === 'FORCE_DETECT') {
            const state = extractState();
            if (state) {
              sendState(state);
              sendResponse({ success: true, state });
            } else {
               sendResponse({ success: false });
            }
            return true;
          }
        });
      } catch (e) { console.error(e); }

      // Init
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(connectWebSocket, 1000));
      } else {
        setTimeout(connectWebSocket, 1000);
      }
  } catch(globalErr) {
     console.log('[Super8] Erro Global:', globalErr);
  }
})();
