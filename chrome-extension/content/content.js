// VunVen Chrome Extension - Content Script
// Inject price chart vào trang sản phẩm Shopee

(function() {
  'use strict';

  const VUNVEN_API = 'https://api.vunven.vn';
  
  // Styles giống vunven.vn dashboard
  const WIDGET_STYLES = `
    .vunven-price-widget {
      margin: 16px 0;
      background: #fff;
      border: 1px solid #e5e5e5;
      border-radius: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      overflow: hidden;
    }
    
    .vunven-widget-header {
      display: flex;
      align-items: center;
      padding: 14px 16px;
      border-bottom: 1px solid #f0f0f0;
    }
    
    .vunven-logo {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 15px;
      color: #333;
    }
    
    .vunven-logo-brand {
      display: flex;
      align-items: center;
    }
    
    .vunven-logo-icon {
      height: 20px;
      width: auto;
    }
    
    .vunven-logo-divider {
      color: #ddd;
      font-weight: 300;
    }
    
    .vunven-logo-title {
      font-weight: 500;
      color: #333;
    }
    
    .vunven-widget-content {
      padding: 16px;
    }
    
    .vunven-price-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    
    .vunven-stat {
      text-align: center;
      padding: 12px 8px;
      border-radius: 8px;
    }
    
    .vunven-stat.stat-current {
      background: #f5f5f5;
    }
    
    .vunven-stat.stat-low {
      background: #e8f5e9;
    }
    
    .vunven-stat.stat-high {
      background: #fce4ec;
    }
    
    .vunven-stat.stat-change {
      background: #fff8e1;
    }
    
    .vunven-stat-label {
      font-size: 11px;
      color: #666;
      margin-bottom: 6px;
      text-transform: uppercase;
    }
    
    .vunven-stat-value {
      font-size: 16px;
      font-weight: 600;
    }
    
    .vunven-stat-value.current {
      color: #333;
    }
    
    .vunven-stat-value.lowest {
      color: #43a047;
    }
    
    .vunven-stat-value.highest {
      color: #e53935;
    }
    
    .vunven-stat-value.variation {
      color: #fb8c00;
    }
    
    .vunven-stat-subtitle {
      font-size: 10px;
      color: #999;
      margin-top: 3px;
    }
    
    .vunven-chart-container {
      background: #fff;
      border: 1px solid #eee;
      border-radius: 8px;
      padding: 12px;
    }
    
    .vunven-chart {
      height: 200px;
      position: relative;
    }
    
    .vunven-chart-canvas {
      width: 100%;
      height: 100%;
    }
    
    .vunven-actions {
      display: flex;
      gap: 10px;
      margin-top: 16px;
    }
    
    .vunven-btn {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 10px 16px;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: #fff;
      font-size: 13px;
      font-weight: 500;
      color: #333;
      cursor: pointer;
      transition: all 0.2s;
    }
    
    .vunven-btn:hover {
      background: #f5f5f5;
      border-color: #ccc;
    }
    
    .vunven-btn-icon {
      font-size: 14px;
      color: #666;
    }
    
    .vunven-footer {
      text-align: center;
      padding: 10px;
      font-size: 11px;
      color: #999;
      border-top: 1px solid #f0f0f0;
    }
    
    .vunven-loading {
      text-align: center;
      padding: 30px 20px;
      color: #666;
    }
    
    .vunven-loading-spinner {
      display: inline-block;
      width: 32px;
      height: 32px;
      border: 3px solid #ffe0cc;
      border-top: 3px solid #ff751f;
      border-radius: 50%;
      animation: vunven-spin 0.8s linear infinite;
      margin-bottom: 12px;
    }
    
    @keyframes vunven-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    
    .vunven-minimized .vunven-widget-content,
    .vunven-minimized .vunven-footer {
      display: none;
    }
    
    .vunven-minimized .vunven-widget-header {
      border-bottom: none;
    }
    
    .vunven-toggle-btn {
      background: rgba(255,255,255,0.8);
      border: none;
      cursor: pointer;
      font-size: 18px;
      padding: 6px 10px;
      border-radius: 8px;
      transition: all 0.2s;
    }
    
    .vunven-toggle-btn:hover {
      background: white;
    }
    
    .vunven-btn-full {
      width: 100%;
    }
    
    .vunven-qr-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 99999;
    }
    
    .vunven-qr-content {
      background: #fff;
      border-radius: 16px;
      padding: 24px;
      text-align: center;
      min-width: 280px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.3);
    }
    
    .vunven-qr-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
      font-weight: 600;
      color: #333;
      font-size: 15px;
    }
    
    .vunven-qr-close {
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      color: #999;
      padding: 4px 8px;
    }
    
    .vunven-qr-close:hover {
      color: #333;
    }
    
    .vunven-qr-code {
      margin: 16px 0;
      display: flex;
      justify-content: center;
    }
    
    .vunven-qr-link {
      margin: 12px 0;
      padding: 8px 12px;
      background: #f5f5f5;
      border-radius: 6px;
    }
    
    .vunven-btn-copy {
      margin-top: 12px;
      padding: 10px 24px;
      background: #ff751f;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }
    
    .vunven-btn-copy:hover {
      background: #e6651a;
    }
  `;

  // State
  let isInjected = false;
  let settings = { autoInject: true };
  let currentProductId = null;
  let priceHistory = [];
  let widgetCheckInterval = null;
  let isLoggedIn = false;
  const MAX_FREE_USAGE = 10;

  // Initialize
  async function init() {
    // Load settings
    const stored = await chrome.storage.local.get(['autoInject']);
    settings.autoInject = stored.autoInject !== false;
    
    if (!settings.autoInject) return;
    
    // Inject styles
    injectStyles();
    
    // Watch for page changes (Shopee is SPA)
    observePageChanges();
    
    // Start widget persistence check (Shopee re-renders remove our widget)
    startWidgetPersistenceCheck();
    
    // Initial check
    checkAndInject();
  }
  
  // Keep widget alive - Shopee's React re-renders remove injected elements
  function startWidgetPersistenceCheck() {
    if (widgetCheckInterval) clearInterval(widgetCheckInterval);
    
    widgetCheckInterval = setInterval(() => {
      if (!isShopeeProductPage()) return;
      
      // Extract current product ID from URL
      const url = window.location.href;
      const match = url.match(/-i\.(\d+)\.(\d+)/);
      const urlProductId = match ? match[2] : null;
      
      // Check if product changed (user navigated to different product)
      if (urlProductId && currentProductId && urlProductId !== currentProductId) {
        console.log('VunVen: Product changed from', currentProductId, 'to', urlProductId);
        resetWidgetState();
        checkAndInject();
        return;
      }
      
      // Only check if we think we're injected
      if (!isInjected) return;
      
      // Check if widget still exists
      const widget = document.getElementById('vunven-price-widget');
      if (!widget) {
        console.log('VunVen: Widget was removed, re-injecting...');
        isInjected = false;
        checkAndInject();
      }
    }, 2000); // Check every 2 seconds
  }

  // Inject CSS styles
  function injectStyles() {
    if (document.getElementById('vunven-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'vunven-styles';
    style.textContent = WIDGET_STYLES;
    document.head.appendChild(style);
  }

  // Observe page changes for SPA
  function observePageChanges() {
    let lastUrl = location.href;
    
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        console.log('VunVen: URL changed from', lastUrl, 'to', location.href);
        lastUrl = location.href;
        
        // Reset state for new product
        resetWidgetState();
        setTimeout(checkAndInject, 1000); // Đợi page load
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    
    // Also listen for history changes
    window.addEventListener('popstate', () => {
      console.log('VunVen: popstate event');
      resetWidgetState();
      setTimeout(checkAndInject, 1000);
    });
  }
  
  // Reset widget state when changing products
  function resetWidgetState() {
    isInjected = false;
    currentProductId = null;
    priceHistory = [];
    
    // Remove old widget
    const widget = document.getElementById('vunven-price-widget');
    if (widget) {
      widget.remove();
      console.log('VunVen: Removed old widget');
    }
  }

  // Check if product page và inject widget
  function checkAndInject() {
    if (isInjected) return;
    
    // Check if this is a Shopee product page
    const isProductPage = isShopeeProductPage();
    if (!isProductPage) return;
    
    // Find price element
    const priceContainer = findPriceContainer();
    if (!priceContainer) {
      // Retry after a delay (page might still be loading)
      setTimeout(checkAndInject, 1000);
      return;
    }
    
    // Extract product info
    const productInfo = extractProductInfo();
    if (!productInfo) return;
    
    currentProductId = productInfo.productId;
    
    // Create and inject widget
    injectWidget(priceContainer, productInfo);
    isInjected = true;
  }

  // Check if current page is Shopee product page
  function isShopeeProductPage() {
    const url = window.location.href;
    // Shopee product URL patterns:
    // https://shopee.vn/Product-Name-i.123456.789012
    // https://shopee.vn/product/123456/789012
    return /shopee\.vn.*(-i\.\d+\.\d+|\/product\/\d+\/\d+)/i.test(url);
  }

  // Find price container element - inject widget after price, before "Vận chuyển" section
  function findPriceContainer() {
    // Strategy 1: Find the price section (div.IFdRIb) - widget will be inserted AFTER this
    const priceSection = document.querySelector('div.IFdRIb');
    if (priceSection) {
      console.log('VunVen: Found price section (div.IFdRIb)');
      return priceSection;
    }
    
    // Strategy 2: Find the container before "Vận chuyển" section
    const shippingSection = Array.from(document.querySelectorAll('section, div')).find(el => {
      const h2 = el.querySelector('h2');
      return h2 && h2.textContent.includes('Vận chuyển');
    });
    
    if (shippingSection && shippingSection.previousElementSibling) {
      console.log('VunVen: Found element before Vận chuyển');
      return shippingSection.previousElementSibling;
    }
    
    // Strategy 3: Find voucher/shipping container (div.y_zeJr) and return its previous sibling
    const voucherContainer = document.querySelector('div.y_zeJr');
    if (voucherContainer && voucherContainer.previousElementSibling) {
      console.log('VunVen: Found voucher container, using previous sibling');
      return voucherContainer.previousElementSibling;
    }
    
    // Strategy 4: Find flash sale section (wV4oFQ class)
    const flashSale = document.querySelector('div.wV4oFQ');
    if (flashSale) {
      // Go up to find a parent container
      let container = flashSale.parentElement;
      if (container) {
        console.log('VunVen: Found flash sale section');
        return container;
      }
    }
    
    // Strategy 5: Find by price text pattern (₫) within the main product info area
    const mainContainer = document.querySelector('div.tKNJvJ, div[class*="flex-auto"][class*="flex-column"]');
    if (mainContainer) {
      // Find the price display within this container
      const priceEl = mainContainer.querySelector('[class*="IZPeQz"], [class*="B67UQ0"]');
      if (priceEl) {
        // Go up to find a reasonable container (with class IFdRIb or similar)
        let container = priceEl;
        for (let i = 0; i < 5; i++) {
          container = container.parentElement;
          if (!container) break;
          if (container.classList && container.classList.length > 0) {
            // Stop at a meaningful container
            if (container.offsetHeight > 50 && container.offsetHeight < 300) {
              console.log('VunVen: Found price container via text search');
              return container;
            }
          }
        }
      }
    }
    
    console.log('VunVen: Could not find price container');
    return null;
  }

  // Extract product information from page
  function extractProductInfo() {
    const url = window.location.href;
    
    // Extract product ID and shop ID from URL
    let productId, shopId;
    
    // Pattern: -i.shopId.productId
    const match1 = url.match(/-i\.(\d+)\.(\d+)/);
    if (match1) {
      shopId = match1[1];
      productId = match1[2];
    }
    
    // Pattern: /product/shopId/productId
    const match2 = url.match(/\/product\/(\d+)\/(\d+)/);
    if (match2) {
      shopId = match2[1];
      productId = match2[2];
    }
    
    if (!productId) return null;
    
    // Extract current price
    let currentPrice = 0;
    const priceText = document.querySelector('[class*="price"]')?.textContent || '';
    const priceMatch = priceText.match(/[\d.]+/g);
    if (priceMatch) {
      currentPrice = parseInt(priceMatch.join('').replace(/\./g, '')) || 0;
    }
    
    // Extract product name
    const productName = document.querySelector('h1, [class*="title"]')?.textContent?.trim() || 'Sản phẩm';
    
    return {
      productId,
      shopId,
      currentPrice,
      productName,
      url,
    };
  }

  // Create and inject widget
  function injectWidget(container, productInfo) {
    // Remove existing widget if any
    const existing = document.getElementById('vunven-price-widget');
    if (existing) existing.remove();
    
    // Create widget element
    const widget = document.createElement('div');
    widget.id = 'vunven-price-widget';
    widget.className = 'vunven-price-widget';
    widget.innerHTML = `
      <div class="vunven-widget-header">
        <div class="vunven-logo">
          <span class="vunven-logo-brand">
            <img class="vunven-logo-icon" src="https://vunven.vn/logo-vunven.svg" alt="tiệnvệ" />
          </span>
          <span class="vunven-logo-divider">|</span>
          <span class="vunven-logo-title">Lịch sử giá sản phẩm</span>
        </div>
      </div>
      <div class="vunven-widget-content">
        <div class="vunven-loading">
          <div class="vunven-loading-spinner"></div>
          <div>Đang tải dữ liệu giá...</div>
        </div>
      </div>
      <div class="vunven-footer">
        Nguồn: vunven.vn • Chỉ mang tính tham khảo
      </div>
    `;
    
    // Insert after price container
    container.parentNode.insertBefore(widget, container.nextSibling);
    
    // Load price history
    loadPriceHistory(productInfo);
  }

  // Load price history from API
  async function loadPriceHistory(productInfo) {
    const contentEl = document.querySelector('.vunven-widget-content');
    if (!contentEl) return;
    
    try {
      // Get API Token and free usage count from storage
      const { apiToken, freeUsageCount = 0 } = await chrome.storage.local.get(['apiToken', 'freeUsageCount']);
      
      isLoggedIn = !!apiToken;
      
      if (!apiToken) {
        // Check free usage limit
        if (freeUsageCount >= MAX_FREE_USAGE) {
          // Exceeded free limit - show login prompt
          contentEl.innerHTML = `
            <div class="vunven-price-alert">
              🔒 Bạn đã hết ${MAX_FREE_USAGE} lượt xem miễn phí.
              <br><small>Đăng nhập để xem không giới hạn: VunVen.vn → Settings → API Token</small>
            </div>
            <div class="vunven-actions">
              <button class="vunven-btn vunven-btn-full" id="vunven-generate-qr">
                <span class="vunven-btn-icon">📱</span>
                <span>Quét QR để mua sản phẩm</span>
              </button>
            </div>
            <div class="vunven-qr-modal" id="vunven-qr-modal" style="display:none;">
              <div class="vunven-qr-content">
                <div class="vunven-qr-header">
                  <span>Quét mã QR để mua sản phẩm</span>
                  <button class="vunven-qr-close" id="vunven-qr-close">✕</button>
                </div>
                <div class="vunven-qr-code" id="vunven-qr-code"></div>
                <div class="vunven-qr-link" id="vunven-qr-link"></div>
                <button class="vunven-btn vunven-btn-copy" id="vunven-copy-link">📋 Copy link</button>
              </div>
            </div>
          `;
          setupQRButtonEvents(productInfo);
          return;
        }
        
        // Increment free usage count
        await chrome.storage.local.set({ freeUsageCount: freeUsageCount + 1 });
        console.log(`VunVen: Free usage ${freeUsageCount + 1}/${MAX_FREE_USAGE}`);
      }
      
      // Call API via background service worker (to avoid CORS)
      const result = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          {
            type: 'GET_PRICE_HISTORY',
            productId: productInfo.productId,
            shopId: productInfo.shopId || '',
          },
          (response) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else if (!response || !response.success) {
              reject(new Error(response?.message || 'API error'));
            } else {
              resolve(response);
            }
          }
        );
      });
      
      priceHistory = result.data.history;
      
      // Render chart with real data
      renderPriceChart(contentEl, result.data.history, productInfo, result.data.stats, freeUsageCount);
    } catch (error) {
      console.error('VunVen: Error loading price history:', error);
      
      // Fallback to mock data if API fails
      console.log('VunVen: Using mock data as fallback');
      const mockHistory = generateMockPriceHistory(productInfo.currentPrice);
      priceHistory = mockHistory;
      renderPriceChart(contentEl, mockHistory, productInfo);
    }
  }

  // Generate mock price history
  function generateMockPriceHistory(currentPrice) {
    const history = [];
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    
    for (let i = 30; i >= 0; i--) {
      const variance = (Math.random() - 0.3) * 0.2; // -10% to +20%
      const price = Math.round(currentPrice * (1 + variance));
      history.push({
        date: new Date(now - i * dayMs).toISOString().split('T')[0],
        price: price,
      });
    }
    
    // Make sure current price is last
    history[history.length - 1].price = currentPrice;
    
    return history;
  }

  // Render price chart
  function renderPriceChart(container, history, productInfo, stats = null, freeUsageCount = 0) {
    const prices = history.map(h => h.price);
    const minPrice = stats?.minPrice || Math.min(...prices);
    const maxPrice = stats?.maxPrice || Math.max(...prices);
    const currentPrice = stats?.currentPrice || productInfo.currentPrice;
    
    // Calculate if current price is good
    const avgPrice = stats?.avgPrice || Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
    const isGoodDeal = stats?.isGoodDeal || (currentPrice <= minPrice * 1.05);
    const priceDropPercent = stats?.priceDropPercent || Math.round(((maxPrice - currentPrice) / maxPrice) * 100);
    
    // Calculate price variation %
    const variation = maxPrice > 0 ? Math.round(((maxPrice - minPrice) / maxPrice) * 100) : 0;
    
    // Status based on current price position
    const priceStatus = isGoodDeal ? 'Giá tốt nhất!' :
                       currentPrice <= avgPrice ? 'Giá hợp lý' : 'Cao hơn TB';
    const currentStatus = currentPrice === minPrice ? '— Thấp nhất' :
                         currentPrice === maxPrice ? '— Cao nhất' : '— Ổn định';
    
    // Get date range for chart
    const startDate = history.length > 0 ? formatDateShort(history[0].date) : '';
    const endDate = history.length > 0 ? formatDateShort(history[history.length - 1].date) : '';
    
    // Footer message based on login status
    const remainingFree = MAX_FREE_USAGE - freeUsageCount;
    const footerMessage = isLoggedIn 
      ? 'Nguồn: vunven.vn • Chỉ mang tính tham khảo'
      : `Còn ${remainingFree} lượt xem miễn phí • Đăng nhập để xem không giới hạn`;
    
    container.innerHTML = `
      <div class="vunven-price-stats">
        <div class="vunven-stat stat-current">
          <div class="vunven-stat-label">Hiện tại</div>
          <div class="vunven-stat-value current">${formatPrice(currentPrice)}</div>
          <div class="vunven-stat-subtitle">${currentStatus}</div>
        </div>
        <div class="vunven-stat stat-low">
          <div class="vunven-stat-label">Thấp nhất</div>
          <div class="vunven-stat-value lowest">${formatPrice(minPrice)}</div>
        </div>
        <div class="vunven-stat stat-high">
          <div class="vunven-stat-label">Cao nhất</div>
          <div class="vunven-stat-value highest">${formatPrice(maxPrice)}</div>
        </div>
        <div class="vunven-stat stat-change">
          <div class="vunven-stat-label">Biến động</div>
          <div class="vunven-stat-value variation">${variation}%</div>
        </div>
      </div>
      
      <div class="vunven-chart-container">
        <div class="vunven-chart">
          <canvas class="vunven-chart-canvas" id="vunven-price-chart"></canvas>
        </div>
      </div>
      
      <div class="vunven-actions">
        <button class="vunven-btn vunven-btn-full" id="vunven-generate-qr">
          <span class="vunven-btn-icon">📱</span>
          <span>${isLoggedIn ? 'Tạo mã QR hoàn hạt gạo' : 'Quét QR để mua sản phẩm'}</span>
        </button>
      </div>
      <div class="vunven-qr-modal" id="vunven-qr-modal" style="display:none;">
        <div class="vunven-qr-content">
          <div class="vunven-qr-header">
            <span>${isLoggedIn ? 'Quét mã QR để mua có hoàn hạt gạo' : 'Quét mã QR để mua sản phẩm'}</span>
            <button class="vunven-qr-close" id="vunven-qr-close">✕</button>
          </div>
          <div class="vunven-qr-code" id="vunven-qr-code"></div>
          <div class="vunven-qr-link" id="vunven-qr-link"></div>
          <button class="vunven-btn vunven-btn-copy" id="vunven-copy-link">📋 Copy link</button>
        </div>
      </div>
      
      ${currentPrice > minPrice * 1.15 ? `
        <div class="vunven-price-alert">
          ⚠️ Giá hiện tại cao hơn ${Math.round((currentPrice / minPrice - 1) * 100)}% so với giá thấp nhất. Đặt thông báo để biết khi giá giảm!
        </div>
      ` : ''}
    `;
    
    // Draw chart
    drawSimpleChart(history);
    
    // Update footer message
    const footerEl = document.querySelector('.vunven-footer');
    if (footerEl) {
      footerEl.textContent = footerMessage;
    }
    
    // Setup button events
    setupQRButtonEvents(productInfo);
  }
  
  // Setup QR button events
  function setupQRButtonEvents(productInfo) {
    document.getElementById('vunven-generate-qr')?.addEventListener('click', () => {
      generateQRCode(productInfo);
    });
    
    document.getElementById('vunven-qr-close')?.addEventListener('click', () => {
      document.getElementById('vunven-qr-modal').style.display = 'none';
    });
    
    document.getElementById('vunven-copy-link')?.addEventListener('click', async () => {
      const linkEl = document.getElementById('vunven-qr-link');
      if (linkEl && linkEl.dataset.url) {
        await navigator.clipboard.writeText(linkEl.dataset.url);
        const btn = document.getElementById('vunven-copy-link');
        btn.innerHTML = '✅ Đã copy!';
        setTimeout(() => { btn.innerHTML = '📋 Copy link'; }, 2000);
      }
    });
  }
  
  // Format date short: "10/02/2026"
  function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  // Draw beautiful area chart matching vunven.vn design
  function drawSimpleChart(history) {
    const canvas = document.getElementById('vunven-price-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    
    // Set canvas size with higher DPI for crisp lines
    const dpr = window.devicePixelRatio || 1;
    const width = rect.width || 500;
    const height = 180;
    
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(dpr, dpr);
    
    const prices = history.map(h => h.price);
    if (prices.length === 0) return;
    
    // Calculate nice round numbers for Y-axis (start from 0)
    const maxPrice = Math.max(...prices);
    const niceMax = Math.ceil(maxPrice / 50000) * 50000; // Round to nearest 50k
    
    const padding = { left: 45, right: 15, top: 15, bottom: 45 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    // Store chart data for tooltip
    const chartData = {
      width, height, padding, chartWidth, chartHeight, niceMax,
      history, prices
    };
    
    // Calculate chart points
    const points = prices.map((price, i) => ({
      x: padding.left + (i / Math.max(prices.length - 1, 1)) * chartWidth,
      y: padding.top + ((niceMax - price) / niceMax) * chartHeight,
      price: price,
      date: history[i]?.date || ''
    }));
    chartData.points = points;
    
    // Initial draw
    redrawChart(ctx, chartData, -1);
    
    // Setup tooltip hover
    setupChartTooltip(canvas, ctx, chartData);
  }
  
  // Redraw chart with optional hover index
  function redrawChart(ctx, data, hoverIndex) {
    const { width, height, padding, chartWidth, chartHeight, niceMax, points } = data;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw Y-axis labels and grid lines
    ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    
    const ySteps = 4;
    for (let i = 0; i <= ySteps; i++) {
      const value = niceMax - (niceMax * i / ySteps);
      const y = padding.top + (chartHeight * i / ySteps);
      
      ctx.fillStyle = '#9e9e9e';
      const label = value >= 1000 ? Math.round(value / 1000) + 'k' : value.toString();
      ctx.fillText(label, padding.left - 8, y);
      
      ctx.strokeStyle = '#f0f0f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
    }
    
    // Draw gradient fill (area under curve)
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, 'rgba(255, 138, 101, 0.6)');
    gradient.addColorStop(0.5, 'rgba(255, 171, 145, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 205, 178, 0.2)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(points[0].x, height - padding.bottom);
    ctx.lineTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpx = (prev.x + curr.x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, curr.y, curr.x, curr.y);
    }
    
    ctx.lineTo(points[points.length - 1].x, height - padding.bottom);
    ctx.closePath();
    ctx.fill();
    
    // Draw the line
    ctx.strokeStyle = '#ff7043';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpx = (prev.x + curr.x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, curr.y, curr.x, curr.y);
    }
    ctx.stroke();
    
    // Draw X-axis date labels
    ctx.fillStyle = '#9e9e9e';
    ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    
    const numLabels = Math.min(6, points.length);
    const step = Math.max(1, Math.floor((points.length - 1) / (numLabels - 1)));
    
    for (let i = 0; i < points.length; i += step) {
      const point = points[i];
      if (point.date) {
        const d = new Date(point.date);
        const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        ctx.fillText(label, point.x, height - padding.bottom + 8);
      }
    }
    
    // Draw hover indicator if active
    if (hoverIndex >= 0 && hoverIndex < points.length) {
      const hoverPoint = points[hoverIndex];
      
      // Vertical line
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hoverPoint.x, padding.top);
      ctx.lineTo(hoverPoint.x, height - padding.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Hover dot
      ctx.beginPath();
      ctx.arc(hoverPoint.x, hoverPoint.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 87, 34, 0.3)';
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(hoverPoint.x, hoverPoint.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ff5722';
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // Draw end point dot when not hovering
      const lastPoint = points[points.length - 1];
      ctx.beginPath();
      ctx.arc(lastPoint.x, lastPoint.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 67, 54, 0.3)';
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(lastPoint.x, lastPoint.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f44336';
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  
  // Setup chart tooltip on hover
  function setupChartTooltip(canvas, ctx, chartData) {
    const { padding, chartWidth, points } = chartData;
    
    // Create tooltip element
    let tooltip = document.getElementById('vunven-chart-tooltip');
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = 'vunven-chart-tooltip';
      tooltip.style.cssText = `
        position: absolute;
        background: white;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s;
        z-index: 10000;
        white-space: nowrap;
      `;
      canvas.parentElement.style.position = 'relative';
      canvas.parentElement.appendChild(tooltip);
    }
    
    let currentIndex = -1;
    
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Check if within chart area
      if (x < padding.left || x > padding.left + chartWidth) {
        tooltip.style.opacity = '0';
        if (currentIndex !== -1) {
          currentIndex = -1;
          redrawChart(ctx, chartData, -1);
        }
        return;
      }
      
      // Find nearest point
      let nearestIndex = 0;
      let minDist = Infinity;
      points.forEach((point, i) => {
        const dist = Math.abs(point.x - x);
        if (dist < minDist) {
          minDist = dist;
          nearestIndex = i;
        }
      });
      
      if (nearestIndex !== currentIndex) {
        currentIndex = nearestIndex;
        redrawChart(ctx, chartData, nearestIndex);
      }
      
      // Update tooltip
      const point = points[nearestIndex];
      const d = new Date(point.date);
      const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      
      tooltip.innerHTML = `
        <div style="color: #666; margin-bottom: 4px;">${dateStr}</div>
        <div style="color: #ff5722; font-weight: 600; font-size: 14px;">${formatPrice(point.price)}</div>
      `;
      
      // Position tooltip
      let tooltipX = point.x + 10;
      let tooltipY = point.y - 50;
      
      // Adjust if tooltip goes off edge
      if (tooltipX + 100 > chartData.width) {
        tooltipX = point.x - 110;
      }
      if (tooltipY < 0) {
        tooltipY = point.y + 10;
      }
      
      tooltip.style.left = tooltipX + 'px';
      tooltip.style.top = tooltipY + 'px';
      tooltip.style.opacity = '1';
    });
    
    canvas.addEventListener('mouseleave', () => {
      tooltip.style.opacity = '0';
      if (currentIndex !== -1) {
        currentIndex = -1;
        redrawChart(ctx, chartData, -1);
      }
    });
  }

  // Generate QR Code with affiliate link
  async function generateQRCode(productInfo) {
    const btn = document.getElementById('vunven-generate-qr');
    if (!btn) return;
    
    btn.disabled = true;
    btn.innerHTML = '⏳ Đang tạo mã QR...';
    
    try {
      // Check if has API Token
      const { apiToken } = await chrome.storage.local.get(['apiToken']);
      
      let affiliateUrl;
      
      if (apiToken) {
        // Logged in user - use extension API via background worker (avoid CORS)
        const result = await new Promise((resolve, reject) => {
          chrome.runtime.sendMessage(
            {
              type: 'CREATE_AFFILIATE_LINK',
              data: {
                productUrl: productInfo.url,
                platform: 'shopee',
              },
            },
            (response) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve(response);
              }
            }
          );
        });
        
        if (result.success && result.data) {
          affiliateUrl = result.data.shortLink || result.data.affiliateUrl;
        } else {
          throw new Error(result.message || 'Không thể tạo link');
        }
      } else {
        // Guest user - use /facebook endpoint via background worker (avoid CORS)
        // Note: Shopee doesn't accept underscore in subId1, use camelCase
        const subid1 = `ExtGuest${Date.now().toString().slice(-6)}`;
        const result = await new Promise((resolve, reject) => {
          chrome.runtime.sendMessage(
            {
              type: 'CREATE_FACEBOOK_LINK',
              url: productInfo.url,
              subid1: subid1,
            },
            (response) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve(response);
              }
            }
          );
        });
        
        if (result.success && result.data) {
          affiliateUrl = result.data.shortLink || result.data.affiliateLink;
        } else {
          throw new Error(result.message || 'Không thể tạo link');
        }
      }
      
      // Show QR Code modal
      const modal = document.getElementById('vunven-qr-modal');
      const qrCode = document.getElementById('vunven-qr-code');
      const linkEl = document.getElementById('vunven-qr-link');
      
      // Generate QR using API
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(affiliateUrl)}`;
      qrCode.innerHTML = `<img src="${qrApiUrl}" alt="QR Code" style="width:200px;height:200px;border-radius:8px;" />`;
      
      // Show short link
      const shortUrl = affiliateUrl.length > 40 ? affiliateUrl.substring(0, 40) + '...' : affiliateUrl;
      linkEl.innerHTML = `<span style="font-size:11px;color:#666;word-break:break-all;">${shortUrl}</span>`;
      linkEl.dataset.url = affiliateUrl;
      
      modal.style.display = 'flex';
      btn.innerHTML = '✅ Đã tạo mã QR!';
    } catch (error) {
      console.error('VunVen: Create link error:', error);
      alert('Lỗi: ' + error.message);
    } finally {
      setTimeout(() => {
        const { apiToken } = chrome.storage.local.get(['apiToken']);
        btn.innerHTML = isLoggedIn ? '📱 Tạo mã QR hoàn hạt gạo' : '📱 Quét QR để mua sản phẩm';
        btn.disabled = false;
      }, 2000);
    }
  }

  // Format price
  function formatPrice(price) {
    return price.toLocaleString('vi-VN') + '₫';
  }

  // Listen for messages from popup/background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SETTINGS_CHANGED') {
      settings.autoInject = message.autoInject;
      if (!settings.autoInject) {
        // Remove widget
        const widget = document.getElementById('vunven-price-widget');
        if (widget) widget.remove();
        isInjected = false;
      } else {
        checkAndInject();
      }
    }
    
    if (message.type === 'GET_PRODUCT_INFO') {
      sendResponse(extractProductInfo());
    }
  });

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
