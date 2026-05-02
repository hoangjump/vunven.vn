/**
 * Shopee API Interceptor — injected into page context (MAIN world)
 * Captures security headers from Shopee SDK, then uses them for API calls.
 * Communication with content script via window.postMessage.
 */

(function () {
  if (window.__TVP_SHOPEE_API__) return;
  window.__TVP_SHOPEE_API__ = true;

  const SECURITY_KEYS = [
    'af-ac-enc-dat', 'af-ac-enc-sz-token',
    'x-sap-ri', 'x-sap-sec', 'x-sz-sdk-version',
    'affiliate-program-type',
  ];

  let capturedHeaders = {};

  // ==========================================
  // HOOK FETCH TO CAPTURE HEADERS
  // ==========================================
  const origFetch = window.fetch;
  window.fetch = function (url, opts) {
    if (opts?.headers) {
      try {
        const h = opts.headers instanceof Headers
          ? opts.headers
          : new Headers(opts.headers);
        SECURITY_KEYS.forEach(k => {
          const v = h.get(k);
          if (v) capturedHeaders[k] = v;
        });
      } catch { /* ignore */ }
    }
    return origFetch.apply(this, arguments);
  };

  // HOOK XHR
  const origSetH = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
    if (SECURITY_KEYS.includes(k?.toLowerCase())) {
      capturedHeaders[k.toLowerCase()] = v;
    }
    return origSetH.apply(this, arguments);
  };

  // ==========================================
  // TRIGGER: fire a small request so Shopee SDK generates headers
  // ==========================================
  function triggerCapture() {
    return origFetch('/api/v3/offer/product/list?list_type=0&keyword=test&sort_type=1&page_offset=0&page_limit=1&client_type=1&filter_types=2', {
      credentials: 'include',
    }).catch(() => {});
  }

  async function ensureHeaders() {
    if (Object.keys(capturedHeaders).length >= 3) return true;
    await triggerCapture();
    // Wait for headers to be captured
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 300));
      if (Object.keys(capturedHeaders).length >= 3) return true;
    }
    return Object.keys(capturedHeaders).length >= 2;
  }

  // ==========================================
  // SHOPEE API CALLS
  // ==========================================

  async function searchProducts({ keyword, sortType = 1, offset = 0, limit = 50 }) {
    await ensureHeaders();

    const params = new URLSearchParams({
      list_type: '0',
      keyword: keyword,
      sort_type: String(sortType),
      page_offset: String(offset),
      page_limit: String(Math.min(limit, 50)),
      client_type: '1',
      filter_types: '2',
    });

    const res = await origFetch(`/api/v3/offer/product/list?${params}`, {
      headers: {
        'accept': 'application/json, text/plain, */*',
        ...capturedHeaders,
      },
      credentials: 'include',
    });

    if (res.status === 403) {
      capturedHeaders = {};
      throw new Error('403_RETRY');
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = await res.json();
    if (json.code !== 0) throw new Error(`API: ${json.msg || json.message}`);
    return json.data?.list || [];
  }

  async function searchWithRetry({ keyword, offset = 0, limit = 50, maxRetries = 3 }) {
    for (let i = 1; i <= maxRetries; i++) {
      try {
        return await searchProducts({ keyword, offset, limit });
      } catch (e) {
        if (i === maxRetries) throw e;
        if (e.message === '403_RETRY') {
          capturedHeaders = {};
          await ensureHeaders();
        }
        await new Promise(r => setTimeout(r, 1000 * i));
      }
    }
    return [];
  }

  /**
   * Search all pages for a keyword up to maxItems
   */
  async function searchAll({ keyword, maxItems = 1000, delayMs = 1500, onProgress }) {
    const all = [];
    let offset = 0;

    while (all.length < maxItems) {
      const items = await searchWithRetry({ keyword, offset, limit: 50 });
      all.push(...items);

      if (onProgress) {
        window.postMessage({
          __tvpProgress: true,
          keyword,
          count: all.length,
          pageItems: items.length,
        }, '*');
      }

      if (items.length < 50) break; // Last page
      offset += 50;
      if (all.length < maxItems) {
        await new Promise(r => setTimeout(r, delayMs));
      }
    }

    return all.slice(0, maxItems);
  }

  // ==========================================
  // MESSAGE BRIDGE: Content Script ↔ Page Context
  // ==========================================
  window.addEventListener('message', async (e) => {
    if (e.source !== window || !e.data?.__tvpCall) return;

    const { id, fn, args } = e.data;

    try {
      let result;
      switch (fn) {
        case 'searchProducts':
          result = await searchProducts(args);
          break;
        case 'searchAll':
          result = await searchAll(args);
          break;
        case 'searchWithRetry':
          result = await searchWithRetry(args);
          break;
        case 'ensureHeaders':
          result = await ensureHeaders();
          break;
        default:
          throw new Error(`Unknown function: ${fn}`);
      }
      window.postMessage({ __tvpResult: true, id, data: result }, '*');
    } catch (err) {
      window.postMessage({ __tvpResult: true, id, error: err.message }, '*');
    }
  });

  // Signal ready
  window.postMessage({ __tvpReady: true }, '*');
})();
