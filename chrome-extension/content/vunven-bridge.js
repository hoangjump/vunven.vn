// VunVen Bridge - Content script for vunven.vn
// This script allows vunven.vn to communicate with the extension

(function() {
  'use strict';

  // Mark that extension is installed
  document.documentElement.setAttribute('data-vunven-extension', 'installed');
  document.documentElement.setAttribute('data-vunven-extension-version', chrome.runtime.getManifest().version);

  // Listen for messages from the page
  window.addEventListener('message', async (event) => {
    // Only accept messages from the same window
    if (event.source !== window) return;
    
    const { type, data } = event.data || {};
    
    if (type === 'VUNVEN_EXTENSION_PING') {
      // Respond with extension info
      window.postMessage({
        type: 'VUNVEN_EXTENSION_PONG',
        data: {
          installed: true,
          version: chrome.runtime.getManifest().version,
        }
      }, '*');
    }
    
    if (type === 'VUNVEN_GET_STATUS') {
      // Get current status from storage (don't verify token here to avoid 401)
      const result = await chrome.storage.local.get(['apiToken', 'user']);
      window.postMessage({
        type: 'VUNVEN_STATUS_RESPONSE',
        data: {
          hasToken: !!result.apiToken,
          user: result.user || null,
        }
      }, '*');
    }
    
    if (type === 'VUNVEN_SET_API_TOKEN' && data?.apiToken) {
      // Save the token directly (no verification needed - backend already verified user)
      // The popup will verify on next open and clear if invalid
      try {
        await chrome.storage.local.set({
          apiToken: data.apiToken,
          user: data.user || null, // User info can be passed from the page
        });
        
        window.postMessage({
          type: 'VUNVEN_TOKEN_SAVED',
          data: {
            success: true,
            user: data.user || null,
          }
        }, '*');
      } catch (err) {
        window.postMessage({
          type: 'VUNVEN_TOKEN_SAVED',
          data: {
            success: false,
            error: err.message || 'Không thể lưu token',
          }
        }, '*');
      }
    }
    
    if (type === 'VUNVEN_LOGOUT' || type === 'VUNVEN_CLEAR_TOKEN') {
      // Clear token and user
      await chrome.storage.local.remove(['apiToken', 'user']);
      window.postMessage({
        type: 'VUNVEN_LOGOUT_COMPLETE',
        data: { success: true }
      }, '*');
    }
  });

  // Dispatch event to notify page that extension is ready
  window.dispatchEvent(new CustomEvent('vunven-extension-ready', {
    detail: {
      version: chrome.runtime.getManifest().version,
    }
  }));

  console.log('Vun Vén Extension bridge loaded');
})();
