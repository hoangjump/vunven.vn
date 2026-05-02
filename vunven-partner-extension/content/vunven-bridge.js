/**
 * Vun Vén Partner Bridge — runs on vunven.vn
 * Receives JWT tokens from the website when user logs in.
 * Same pattern as chrome-extension/vunven-bridge.js but stores JWT (not API token).
 */
(function () {
  'use strict';

  // Mark extension installed
  document.documentElement.setAttribute('data-vunven-partner', 'installed');
  document.documentElement.setAttribute('data-vunven-partner-version', chrome.runtime.getManifest().version);

  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    const { type, data } = event.data || {};

    // Ping — check if extension is installed
    if (type === 'TVP_PING') {
      window.postMessage({
        type: 'TVP_PONG',
        data: { installed: true, version: chrome.runtime.getManifest().version },
      }, '*');
    }

    // Get current auth status
    if (type === 'TVP_GET_STATUS') {
      const result = await chrome.storage.local.get(['tv_token', 'tv_user', 'tvp_license']);
      window.postMessage({
        type: 'TVP_STATUS',
        data: {
          loggedIn: !!result.tv_token,
          user: result.tv_user || null,
          license: result.tvp_license || null,
        },
      }, '*');
    }

    // Set JWT tokens from vunven.vn login
    if (type === 'TVP_SET_TOKEN' && data?.accessToken) {
      try {
        await chrome.storage.local.set({
          tv_token: data.accessToken,
          tv_refresh: data.refreshToken || null,
          tv_user: data.user || null,
        });

        // Verify license immediately
        chrome.runtime.sendMessage({ type: 'VERIFY_LICENSE' }, (license) => {
          window.postMessage({
            type: 'TVP_TOKEN_SAVED',
            data: { success: true, user: data.user, license },
          }, '*');
        });
      } catch (err) {
        window.postMessage({
          type: 'TVP_TOKEN_SAVED',
          data: { success: false, error: err.message },
        }, '*');
      }
    }

    // Logout
    if (type === 'TVP_LOGOUT') {
      await chrome.storage.local.remove(['tv_token', 'tv_refresh', 'tv_user', 'tvp_license', 'tvp_license_at']);
      window.postMessage({ type: 'TVP_LOGOUT_DONE', data: { success: true } }, '*');
    }
  });

  // Signal ready
  window.dispatchEvent(new CustomEvent('vunven-partner-ready', {
    detail: { version: chrome.runtime.getManifest().version },
  }));
})();
