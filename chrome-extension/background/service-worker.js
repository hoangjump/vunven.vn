// VunVen Chrome Extension - Background Service Worker
// Handles authentication, API calls, and extension lifecycle

const VUNVEN_API = 'https://api.vunven.vn';
const VUNVEN_WEB = 'https://vunven.vn';

// Extension install/update
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Vun Vén Extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // First install - open welcome page
    chrome.tabs.create({ url: `${VUNVEN_WEB}/welcome-extension` });
  }
  
  // Set default settings
  chrome.storage.local.get(['autoInject', 'priceAlert'], (result) => {
    if (result.autoInject === undefined) {
      chrome.storage.local.set({ autoInject: true });
    }
    if (result.priceAlert === undefined) {
      chrome.storage.local.set({ priceAlert: false });
    }
  });
});

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'CREATE_AFFILIATE_LINK':
      handleCreateAffiliateLink(message.data)
        .then(sendResponse)
        .catch(err => sendResponse({ success: false, message: err.message }));
      return true; // Keep channel open for async response
      
    case 'CREATE_FACEBOOK_LINK':
      handleCreateFacebookLink(message.url, message.subid1)
        .then(sendResponse)
        .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
      
    case 'GET_USER_INFO':
      handleGetUserInfo()
        .then(sendResponse)
        .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
      
    case 'GET_PRICE_HISTORY':
      handleGetPriceHistory(message.productId, message.shopId)
        .then(sendResponse)
        .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
      
    case 'SET_PRICE_ALERT':
      handleSetPriceAlert(message.data)
        .then(sendResponse)
        .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
      
    case 'VERIFY_TOKEN':
      verifyApiToken(message.apiToken)
        .then(sendResponse)
        .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
  }
});

// API Handlers - Using apiToken with X-API-Token header
async function handleCreateAffiliateLink(data) {
  const { apiToken, user } = await chrome.storage.local.get(['apiToken', 'user']);
  
  if (!apiToken) {
    throw new Error('Vui lòng nhập API Token');
  }
  
  const { productUrl, platform } = data;
  
  // Include user's refCode as subid2 for tracking referrals
  const body = { productUrl, platform };
  if (user?.refCode) {
    body.subid2 = user.refCode;
  }
  
  const response = await fetch(`${VUNVEN_API}/api/v1/extension/create-link`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Token': apiToken,
    },
    body: JSON.stringify(body),
  });
  
  const result = await response.json();
  
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Không thể tạo link');
  }
  
  return result;
}

async function handleGetUserInfo() {
  const { apiToken, user } = await chrome.storage.local.get(['apiToken', 'user']);
  
  if (!apiToken) {
    return { success: false, loggedIn: false };
  }
  
  // Refresh user info from Extension API
  try {
    const response = await fetch(`${VUNVEN_API}/api/v1/extension/me`, {
      headers: {
        'X-API-Token': apiToken,
      },
    });
    
    if (response.ok) {
      const result = await response.json();
      if (result.success && result.data) {
        await chrome.storage.local.set({ user: result.data });
        return { success: true, loggedIn: true, user: result.data };
      }
    }
    
    // Token invalid
    await chrome.storage.local.remove(['apiToken', 'user']);
    return { success: false, loggedIn: false };
  } catch (error) {
    console.error('VunVen: Failed to refresh user info:', error);
    return { success: true, loggedIn: true, user }; // Return cached user
  }
}

async function handleGetPriceHistory(productId, shopId) {
  const { apiToken } = await chrome.storage.local.get(['apiToken']);
  
  const params = new URLSearchParams({ productId, platform: 'shopee' });
  if (shopId) params.append('shopId', shopId);
  
  const headers = {
    'X-Extension-Client': 'vunven',
  };
  if (apiToken) {
    headers['X-API-Token'] = apiToken;
  }
  
  const response = await fetch(`${VUNVEN_API}/api/v1/extension/price-history?${params}`, {
    headers,
  });
  
  const result = await response.json();
  
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Không thể lấy lịch sử giá');
  }
  
  return result;
}

async function handleCreateFacebookLink(url, subid1) {
  const response = await fetch(`${VUNVEN_API}/facebook?url=${encodeURIComponent(url)}&subid1=${encodeURIComponent(subid1)}`);
  
  const result = await response.json();
  
  if (!response.ok || !result.success) {
    throw new Error(result.message || result.error || 'Không thể tạo link');
  }
  
  return result;
}

async function handleSetPriceAlert(data) {
  const { apiToken } = await chrome.storage.local.get(['apiToken']);
  
  if (!apiToken) {
    throw new Error('Vui lòng nhập API Token');
  }
  
  const response = await fetch(`${VUNVEN_API}/api/v1/extension/price-alert`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Token': apiToken,
    },
    body: JSON.stringify(data),
  });
  
  const result = await response.json();
  
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Đặt thông báo thất bại');
  }
  
  return result;
}

async function verifyApiToken(apiToken) {
  const response = await fetch(`${VUNVEN_API}/api/v1/extension/me`, {
    headers: {
      'X-API-Token': apiToken,
    },
  });
  
  const result = await response.json();
  
  if (response.ok && result.success && result.data) {
    // Save token and user
    await chrome.storage.local.set({ 
      apiToken,
      user: result.data,
    });
    
    return { success: true, user: result.data };
  }
  
  throw new Error(result.message || 'Token không hợp lệ');
}

// Badge management
function updateBadge(text, color = '#ee4d2d') {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
}

// Check if on supported site and update icon
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    updateIconForTab(tab);
  } catch (error) {
    // Tab might not exist
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    updateIconForTab(tab);
  }
});

function updateIconForTab(tab) {
  if (!tab?.url) return;
  
  const isSupported = /shopee\.vn|tiktok\.com|lazada\.vn/i.test(tab.url);
  
  if (isSupported) {
    updateBadge('✓', '#4caf50');
  } else {
    updateBadge('', '#ee4d2d');
  }
}

// Periodic price check for alerts (every hour)
chrome.alarms.create('checkPriceAlerts', { periodInMinutes: 60 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkPriceAlerts') {
    checkPriceAlerts();
  }
});

async function checkPriceAlerts() {
  // TODO: Implement price alert checking
  // 1. Get saved price alerts from storage
  // 2. Check current prices via API
  // 3. Send notifications if price dropped
  console.log('VunVen: Checking price alerts...');
}

// Listen for messages from vunven.vn website (external)
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  console.log('VunVen: External message received:', message, 'from:', sender);
  
  // Only accept from vunven.vn
  if (!sender.url?.includes('vunven.vn') && !sender.url?.includes('localhost')) {
    sendResponse({ success: false, error: 'Unauthorized' });
    return;
  }
  
  switch (message.type) {
    case 'PING':
      // Check if extension is installed
      sendResponse({ success: true, installed: true, version: chrome.runtime.getManifest().version });
      break;
      
    case 'SET_API_TOKEN':
      // Set API token from website
      verifyApiToken(message.apiToken)
        .then((result) => {
          sendResponse({ success: true, user: result.user });
        })
        .catch((err) => {
          sendResponse({ success: false, error: err.message });
        });
      return true; // Keep channel open for async
      
    case 'GET_STATUS':
      // Get current extension status
      chrome.storage.local.get(['apiToken', 'user'], (result) => {
        sendResponse({
          success: true,
          hasToken: !!result.apiToken,
          user: result.user || null,
        });
      });
      return true; // Keep channel open for async
      
    case 'LOGOUT':
      // Clear token and user
      chrome.storage.local.remove(['apiToken', 'user'], () => {
        sendResponse({ success: true });
      });
      return true;
      
    default:
      sendResponse({ success: false, error: 'Unknown message type' });
  }
});

console.log('VunVen Background Service Worker started');
