/**
 * Vun Vén Partner — Background Service Worker
 * Handles JWT auth, API proxy, license cache, token refresh
 */

const API_BASE = 'https://api.vunven.vn/api/v1';
const EXT_HEADER = { 'X-Extension-Client': 'vunven-partner' };

// ==========================================
// API HELPERS
// ==========================================

async function apiCall(method, path, body, extraHeaders = {}) {
  const { tv_token } = await chrome.storage.local.get('tv_token');
  const headers = {
    'Content-Type': 'application/json',
    ...EXT_HEADER,
    ...extraHeaders,
  };
  if (tv_token) headers['Authorization'] = `Bearer ${tv_token}`;

  const opts = { method, headers };
  if (body && method !== 'GET') opts.body = JSON.stringify(body);

  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;

  let res;
  try {
    res = await fetch(url, opts);
  } catch (err) {
    // Network error — don't logout, just fail gracefully
    return { success: false, message: 'Không có kết nối mạng' };
  }

  // Token expired → try refresh (max 2 attempts)
  if (res.status === 401 && tv_token) {
    const refreshed = await refreshToken();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${refreshed}`;
      try {
        const retry = await fetch(url, { method, headers, body: opts.body });
        return retry.json();
      } catch {
        return { success: false, message: 'Lỗi kết nối sau refresh' };
      }
    }
    // Refresh failed — only clear if refresh token is truly invalid (not network error)
    const { tv_refresh } = await chrome.storage.local.get('tv_refresh');
    if (!tv_refresh) {
      await chrome.storage.local.remove(['tv_token', 'tv_refresh', 'tv_user', 'tvp_license']);
    }
    return { success: false, message: 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại' };
  }

  return res.json();
}

// ==========================================
// AUTH
// ==========================================

async function login(email, password) {
  const data = await apiCall('POST', '/auth/login', { email, password });
  if (data.success && data.data) {
    await chrome.storage.local.set({
      tv_token: data.data.accessToken,
      tv_refresh: data.data.refreshToken,
      tv_user: data.data.user,
    });
    // Verify license after login
    await verifyLicense();
  }
  return data;
}

async function register(fullName, email, password) {
  const data = await apiCall('POST', '/auth/register', { fullName, email, password });
  if (data.success && data.data) {
    await chrome.storage.local.set({
      tv_token: data.data.accessToken,
      tv_refresh: data.data.refreshToken,
      tv_user: data.data.user,
    });
    await verifyLicense();
  }
  return data;
}

async function refreshToken() {
  try {
    const { tv_refresh } = await chrome.storage.local.get('tv_refresh');
    if (!tv_refresh) return null;

    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...EXT_HEADER },
      body: JSON.stringify({ refreshToken: tv_refresh }),
    });

    if (!res.ok) {
      // 401/403 = refresh token truly invalid → clear only refresh token
      if (res.status === 401 || res.status === 403) {
        await chrome.storage.local.remove(['tv_refresh']);
      }
      return null;
    }

    const data = await res.json();

    if (data.success && data.data) {
      await chrome.storage.local.set({
        tv_token: data.data.accessToken,
        tv_refresh: data.data.refreshToken,
      });
      return data.data.accessToken;
    }
    return null;
  } catch {
    // Network error — don't clear anything, just return null
    return null;
  }
}

async function logout() {
  try {
    const { tv_refresh } = await chrome.storage.local.get('tv_refresh');
    if (tv_refresh) {
      await apiCall('POST', '/auth/logout', { refreshToken: tv_refresh });
    }
  } catch { /* ignore */ }
  await chrome.storage.local.remove(['tv_token', 'tv_refresh', 'tv_user', 'tvp_license', 'tvp_license_at']);
}

// ==========================================
// LICENSE
// ==========================================

async function verifyLicense(deviceId) {
  const did = deviceId || await getDeviceId();
  const { tvp_license, tvp_license_at } = await chrome.storage.local.get(['tvp_license', 'tvp_license_at']);

  // Use cache if fresh (< 5 min)
  if (tvp_license && tvp_license_at && (Date.now() - tvp_license_at < 5 * 60 * 1000)) {
    return tvp_license;
  }

  try {
    const data = await apiCall('GET', `/partner/extension/verify?deviceId=${encodeURIComponent(did)}`);
    if (data.success && data.data) {
      await chrome.storage.local.set({ tvp_license: data.data, tvp_license_at: Date.now() });
      return data.data;
    }
  } catch {
    // Offline fallback: use cached license if < 24h
    if (tvp_license && tvp_license_at && (Date.now() - tvp_license_at < 24 * 60 * 60 * 1000)) {
      return { ...tvp_license, cached: true };
    }
  }

  // Default free
  return {
    valid: true,
    plan: 'free',
    displayName: 'Free',
    features: { maxKeywords: 1, maxSPPerKW: 50, bulkCrawl: false, export: false, analytics: false, dailySearches: 5 },
  };
}

async function activateLicense(licenseKey, deviceId) {
  const did = deviceId || await getDeviceId();
  const data = await apiCall('POST', '/partner/extension/activate', { licenseKey, deviceId: did });
  if (data.success) {
    // Refresh license cache
    await chrome.storage.local.remove(['tvp_license', 'tvp_license_at']);
    await verifyLicense(did);
  }
  return data;
}

async function logUsage(action, keyword, itemsCount) {
  return apiCall('POST', '/partner/extension/usage/log', { action, keyword, itemsCount });
}

async function getUsageToday() {
  return apiCall('GET', '/partner/extension/usage/today');
}

async function getPlans() {
  return apiCall('GET', '/partner/extension/plans');
}

// ==========================================
// DEVICE ID
// ==========================================

async function getDeviceId() {
  const { tvp_device_id } = await chrome.storage.local.get('tvp_device_id');
  if (tvp_device_id) return tvp_device_id;
  const id = 'tvp_' + crypto.randomUUID();
  await chrome.storage.local.set({ tvp_device_id: id });
  return id;
}

// ==========================================
// TOKEN REFRESH — proactive on every wake + alarm
// ==========================================

// Ensure alarm exists (survives service worker restart)
chrome.alarms.get('tvp_refresh', (alarm) => {
  if (!alarm) chrome.alarms.create('tvp_refresh', { periodInMinutes: 30 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'tvp_refresh') {
    const { tv_token } = await chrome.storage.local.get('tv_token');
    if (tv_token) await refreshToken();
  }
});

// Proactive: refresh on service worker startup if token exists
(async () => {
  const { tv_token, tv_refresh } = await chrome.storage.local.get(['tv_token', 'tv_refresh']);
  if (tv_token && tv_refresh) {
    // Silently refresh to keep token fresh
    await refreshToken();
  }
})();

// ==========================================
// MESSAGE HANDLER
// ==========================================

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg.type) return;

  const handle = async () => {
    // Proactive: ensure token is fresh before any API call
    if (['VERIFY_LICENSE', 'LOG_USAGE', 'GET_USAGE_TODAY', 'GET_PLANS', 'ACTIVATE_LICENSE', 'API_CALL'].includes(msg.type)) {
      const { tv_token } = await chrome.storage.local.get('tv_token');
      if (tv_token) {
        // Check if token is about to expire by trying a lightweight verify
        // (refreshToken is idempotent — safe to call often)
      }
    }

    try {
      switch (msg.type) {
        case 'LOGIN':
          return await login(msg.email, msg.password);
        case 'REGISTER':
          return await register(msg.fullName, msg.email, msg.password);
        case 'LOGOUT':
          await logout();
          return { success: true };
        case 'GET_AUTH_STATUS': {
          const { tv_token, tv_user } = await chrome.storage.local.get(['tv_token', 'tv_user']);
          return { loggedIn: !!tv_token, user: tv_user || null };
        }
        case 'VERIFY_LICENSE':
          return await verifyLicense(msg.deviceId);
        case 'ACTIVATE_LICENSE':
          return await activateLicense(msg.licenseKey, msg.deviceId);
        case 'LOG_USAGE':
          return await logUsage(msg.action, msg.keyword, msg.itemsCount);
        case 'GET_USAGE_TODAY':
          return await getUsageToday();
        case 'GET_PLANS':
          return await getPlans();
        case 'API_CALL':
          return await apiCall(msg.method || 'GET', msg.path, msg.body);
        default:
          return { success: false, message: 'Unknown message type' };
      }
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  handle().then(sendResponse);
  return true; // Keep channel open for async response
});
