// Background Service Worker for Super8 Extension
const API_BASE = 'http://localhost:8000/api/mines';

// Handle installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[Super8] Extension installed:', details.reason);
  
  // Set default settings
  chrome.storage.local.set({
    serverUrl: API_BASE,
    wsEnabled: true,
    debugMode: false
  });
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GAME_STATE') {
    // Forward to popup if open
    chrome.runtime.sendMessage({
      type: 'UPDATE_POPUP',
      payload: message.payload
    }).catch(() => {
      // Popup not open, ignore
    });
    
    sendResponse({ status: 'received' });
  }
  
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.local.get(['serverUrl', 'wsEnabled', 'debugMode'], (settings) => {
      sendResponse(settings);
    });
    return true; // Keep channel open for async response
  }
  
  if (message.type === 'SAVE_SETTINGS') {
    chrome.storage.local.set(message.settings, () => {
      sendResponse({ status: 'saved' });
    });
    return true;
  }
});

// Handle tab updates - stake.bet.br and stake.com
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && 
      (tab.url?.includes('stake.bet.br') || tab.url?.includes('stake.com'))) {
    console.log('[Super8] Stake tab detected:', tabId);
  }
});
