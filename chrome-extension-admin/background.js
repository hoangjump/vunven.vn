/**
 * Background service worker — handles API calls to VunVen backend
 * Uses API token (permanent) instead of JWT (expires 1h)
 */
const API_BASE = 'https://api.vunven.vn/api/v1';

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'submitLeaderboard') {
    handleSubmit(message.data).then(sendResponse).catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.action === 'loginWithToken') {
    handleTokenLogin(message.token).then(sendResponse).catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.action === 'checkAuth') {
    checkAuth().then(sendResponse).catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.action === 'setAutoCrawl') {
    if (message.enabled) {
      chrome.alarms.create('leaderboard-crawl', { periodInMinutes: 24 * 60 });
      chrome.storage.local.set({ auto_crawl: true });
    } else {
      chrome.alarms.clear('leaderboard-crawl');
      chrome.storage.local.set({ auto_crawl: false });
    }
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'getAutoCrawl') {
    chrome.storage.local.get(['auto_crawl'], (result) => {
      sendResponse({ enabled: !!result.auto_crawl });
    });
    return true;
  }
});

/**
 * Login with API token — verify by calling /users/me with token as Bearer
 * API token format: stored in users.api_token, used as Authorization header
 */
async function handleTokenLogin(apiToken) {
  if (!apiToken) throw new Error('Token trống');

  // Try as API token header first, then as Bearer
  const user = await fetchUser(apiToken);
  if (!user || !user.userId) {
    throw new Error('Token không hợp lệ hoặc đã hết hạn');
  }

  if (user.role !== 'super_admin' && user.role !== 'admin' && user.role !== 'staff') {
    throw new Error('Tài khoản không có quyền admin');
  }

  await chrome.storage.local.set({ api_token: apiToken });
  return { success: true, user };
}

async function fetchUser(token) {
  // Use X-API-Token header (matches ApiTokenGuard)
  const res = await fetch(`${API_BASE}/extension/me`, {
    headers: { 'X-API-Token': token },
  });

  if (!res.ok) throw new Error('Token không hợp lệ');
  const data = await res.json();
  return data.data || data;
}

async function checkAuth() {
  const { api_token } = await chrome.storage.local.get(['api_token']);
  if (!api_token) return { success: false, error: 'No token' };

  try {
    const user = await fetchUser(api_token);
    return { success: true, user };
  } catch {
    return { success: false, error: 'Token invalid' };
  }
}

async function handleSubmit(data) {
  const { api_token } = await chrome.storage.local.get(['api_token']);
  if (!api_token) throw new Error('Chưa đăng nhập');

  const res = await fetch(`${API_BASE}/shopee-leaderboard/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Token': api_token,
    },
    body: JSON.stringify(data),
  });

  const result = await res.json();
  if (!res.ok) throw new Error(result.message || 'Submit failed');
  return result;
}

// Auto-crawl alarm
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'leaderboard-crawl') {
    chrome.tabs.query({ url: 'https://affiliate.shopee.vn/*' }, (tabs) => {
      if (tabs.length > 0) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'autoCrawl' });
      }
    });
  }
});
