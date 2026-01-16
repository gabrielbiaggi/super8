// Popup script for Mines Analyzer
document.addEventListener('DOMContentLoaded', () => {
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const gameActive = document.getElementById('gameActive');
  const noGame = document.getElementById('noGame');
  const probabilityEl = document.getElementById('probability');
  const riskEl = document.getElementById('risk');
  const expectedValueEl = document.getElementById('expectedValue');
  const kellyEl = document.getElementById('kelly');
  const recommendationEl = document.getElementById('recommendation');
  const openDashboardBtn = document.getElementById('openDashboard');

  let isConnected = false;

  // Listen for updates from background script
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'UPDATE_POPUP') {
      updateDisplay(message.payload);
    }
    if (message.type === 'HEARTBEAT' || message.type === 'CONTENT_SCRIPT_CONNECTED') {
       isConnected = true;
       statusDot.classList.add('connected');
       statusText.textContent = 'Sistema Online';
       statusDot.style.background = '#10b981'; 
       
       // Force view switch immediately
       gameActive.style.display = 'block';
       noGame.style.display = 'none';
    }
  });

  // Request current state from active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.url?.includes('stake.com')) {
      chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_STATE' }, (response) => {
        if (response?.state) {
          updateDisplay(response.state);
        }
      });
    }
  });

  function updateDisplay(data) {
    if (!data) return;

    isConnected = true;
    statusDot.classList.add('connected');
    statusText.textContent = 'Conectado';
    gameActive.style.display = 'block';
    noGame.style.display = 'none';

    if (data.analysis) {
      const prob = (data.analysis.nextMoveProbability?.value * 100).toFixed(1);
      probabilityEl.textContent = `${prob}%`;
      probabilityEl.className = 'stat-value ' + getProbabilityClass(data.analysis.nextMoveProbability?.value);

      const risk = (data.analysis.cumulativeRisk * 100).toFixed(1);
      riskEl.textContent = `${risk}%`;
      riskEl.className = 'stat-value ' + getRiskClass(data.analysis.cumulativeRisk);

      const ev = data.analysis.expectedUtility.toFixed(3);
      expectedValueEl.textContent = ev;
      expectedValueEl.className = 'stat-value ' + (data.analysis.expectedUtility > 0 ? 'success' : 'danger');

      const kelly = (data.analysis.kellyOptimalBet * 100).toFixed(1);
      kellyEl.textContent = `${kelly}%`;

      if (data.analysis.recommendation) {
        recommendationEl.textContent = data.analysis.recommendation.action;
        recommendationEl.className = 'recommendation ' + getRecommendationClass(data.analysis.recommendation.action);
      }
    }
  }

  function getProbabilityClass(prob) {
    if (prob > 0.8) return 'success';
    if (prob > 0.5) return 'warning';
    return 'danger';
  }

  function getRiskClass(risk) {
    if (risk < 0.3) return 'success';
    if (risk < 0.6) return 'warning';
    return 'danger';
  }

  function getRecommendationClass(action) {
    switch (action) {
      case 'CONTINUAR': return 'continue';
      case 'CONSIDERAR': return 'consider';
      case 'RISCO_MEDIO':
      case 'PARAR_RETIRAR': return 'stop';
      default: return '';
    }
  }

  openDashboardBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: 'http://localhost:8002/mines' });
  });

  document.getElementById('forceDetect').addEventListener('click', () => {
    statusText.textContent = 'Buscando jogo...';
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'FORCE_DETECT' }, (response) => {
           if (response && response.success) {
             statusText.textContent = 'Encontrado!';
             setTimeout(() => window.close(), 1000); // Fecha popup se encontrar
           } else {
             statusText.textContent = 'Não encontrado';
           }
        });
      }
    });
  });

  // Check connection status periodically
  setInterval(() => {
    if (!isConnected) {
      statusDot.classList.remove('connected');
      statusText.textContent = 'Desconectado';
    }
  }, 5000);
});
