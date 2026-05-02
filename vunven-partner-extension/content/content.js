/**
 * Vun Vén Partner — Content Script (ISOLATED world)
 * Injects shopee-api.js + parser.js into page context (MAIN world)
 * Creates floating button + side panel with 3 tabs
 */

(function () {
  if (window.__TVP_CONTENT__) return;
  window.__TVP_CONTENT__ = true;

  // ==========================================
  // INJECT PAGE SCRIPTS (MAIN world)
  // ==========================================
  function injectScript(file) {
    const s = document.createElement('script');
    s.src = chrome.runtime.getURL(file);
    s.onload = () => s.remove();
    (document.head || document.documentElement).appendChild(s);
  }

  // Parser first, then API (parser is dependency-free)
  injectScript('content/parser.js');
  setTimeout(() => injectScript('content/shopee-api.js'), 100);

  // ==========================================
  // BRIDGE: Call MAIN world functions from ISOLATED world
  // ==========================================
  let callId = 0;
  const pending = {};

  window.addEventListener('message', (e) => {
    if (e.source !== window) return;
    if (e.data?.__tvpResult) {
      const { id, data, error } = e.data;
      if (pending[id]) {
        if (error) pending[id].reject(new Error(error));
        else pending[id].resolve(data);
        delete pending[id];
      }
    }
    if (e.data?.__tvpProgress) {
      // Forward progress to panel
      document.dispatchEvent(new CustomEvent('tvp-progress', { detail: e.data }));
    }
  });

  function callPage(fn, args) {
    return new Promise((resolve, reject) => {
      const id = ++callId;
      pending[id] = { resolve, reject };
      window.postMessage({ __tvpCall: true, id, fn, args }, '*');
      // Timeout 30s
      setTimeout(() => {
        if (pending[id]) {
          delete pending[id];
          reject(new Error('Timeout'));
        }
      }, 30000);
    });
  }

  // ==========================================
  // MESSAGING TO BACKGROUND
  // ==========================================
  function bgMsg(msg) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(msg, (res) => resolve(res));
    });
  }

  // ==========================================
  // STATE
  // ==========================================
  let currentLicense = null;
  let isAuthenticated = false;
  let currentUser = null;
  let panelVisible = false;
  let allProducts = []; // Accumulated search results

  // ==========================================
  // CREATE FLOATING BUTTON
  // ==========================================
  const fab = document.createElement('div');
  fab.id = 'tvp-fab';
  fab.innerHTML = '🔍';
  fab.title = 'Vun Vén Partner';
  document.body.appendChild(fab);

  fab.addEventListener('click', () => {
    if (panelVisible) {
      hidePanel();
    } else {
      showPanel();
    }
  });

  // ==========================================
  // CREATE PANEL
  // ==========================================
  const panel = document.createElement('div');
  panel.id = 'tvp-panel';
  panel.classList.add('tvp-hidden');
  document.body.appendChild(panel);

  function showPanel() {
    panel.classList.remove('tvp-hidden');
    panelVisible = true;
    fab.innerHTML = '✕';
    initPanel();
  }

  function hidePanel() {
    panel.classList.add('tvp-hidden');
    panelVisible = false;
    fab.innerHTML = '🔍';
  }

  // ==========================================
  // PANEL INIT
  // ==========================================
  async function initPanel() {
    // Check auth
    const authStatus = await bgMsg({ type: 'GET_AUTH_STATUS' });
    isAuthenticated = authStatus?.loggedIn;
    currentUser = authStatus?.user;

    if (!isAuthenticated) {
      renderAuthScreen();
      return;
    }

    // Verify license
    currentLicense = await bgMsg({ type: 'VERIFY_LICENSE' });
    renderDashboard();
  }

  // ==========================================
  // AUTH SCREEN — login via vunven.vn (like Telegram/Messenger bots)
  // ==========================================
  let authPollInterval = null;

  function renderAuthScreen() {
    panel.innerHTML = `
      <div class="tvp-header">
        <div class="tvp-header-title">
          <span class="tvp-logo">🔍</span>
          <span>Vun Vén Partner</span>
        </div>
        <button class="tvp-btn-ghost" onclick="this.closest('#tvp-panel').classList.add('tvp-hidden')">✕</button>
      </div>
      <div class="tvp-auth">
        <div class="tvp-auth-hero">
          <h2>Đăng nhập để sử dụng</h2>
          <p class="tvp-text-muted">Đăng nhập bằng tài khoản Vun Vén của bạn.<br/>Chưa có? Đăng ký miễn phí tại vunven.vn</p>
        </div>
        <button id="tvp-login-vunven" class="tvp-btn-primary tvp-full tvp-btn-lg">
          🌐 Đăng nhập bằng vunven.vn
        </button>
        <p id="tvp-auth-waiting" class="tvp-text-muted tvp-center tvp-hidden">
          ⏳ Đang chờ đăng nhập... (tự động nhận sau khi login trên vunven.vn)
        </p>
        <div id="tvp-auth-error" class="tvp-error tvp-hidden"></div>
        <div class="tvp-auth-divider"><span>hoặc</span></div>
        <div class="tvp-license-input">
          <input type="text" id="tvp-key-input" placeholder="TVP-XXXX-XXXX-XXXX" class="tvp-input tvp-mono" maxlength="18" />
          <button id="tvp-key-btn" class="tvp-btn-accent" disabled>Kích hoạt</button>
        </div>
        <p class="tvp-text-muted tvp-center" style="font-size:11px">Nhập key sau khi đã đăng nhập</p>
      </div>
    `;

    // Open vunven.vn login page
    panel.querySelector('#tvp-login-vunven').addEventListener('click', () => {
      // Open vunven.vn with special param so website knows to send token to extension
      window.open('https://vunven.vn/login?ext=partner', '_blank');
      // Show waiting state
      panel.querySelector('#tvp-auth-waiting').classList.remove('tvp-hidden');
      panel.querySelector('#tvp-login-vunven').textContent = '✅ Đã mở vunven.vn — đăng nhập rồi quay lại';
      panel.querySelector('#tvp-login-vunven').disabled = true;

      // Poll for token (bridge on vunven.vn will save token to chrome.storage)
      startAuthPoll();
    });

    // License key
    const keyInput = panel.querySelector('#tvp-key-input');
    const keyBtn = panel.querySelector('#tvp-key-btn');
    keyInput.addEventListener('input', () => {
      keyBtn.disabled = !/^TVP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(keyInput.value.trim());
    });
    keyBtn.addEventListener('click', () => {
      showAuthError('Đăng nhập trước rồi kích hoạt key');
    });
  }

  /**
   * Poll chrome.storage every 2s to check if bridge saved the token
   */
  function startAuthPoll() {
    if (authPollInterval) clearInterval(authPollInterval);

    authPollInterval = setInterval(async () => {
      const authStatus = await bgMsg({ type: 'GET_AUTH_STATUS' });
      if (authStatus?.loggedIn) {
        clearInterval(authPollInterval);
        authPollInterval = null;
        isAuthenticated = true;
        currentUser = authStatus.user;
        currentLicense = await bgMsg({ type: 'VERIFY_LICENSE' });
        renderDashboard();
      }
    }, 2000);

    // Stop polling after 5 minutes
    setTimeout(() => {
      if (authPollInterval) {
        clearInterval(authPollInterval);
        authPollInterval = null;
        const waiting = panel.querySelector('#tvp-auth-waiting');
        if (waiting) waiting.textContent = 'Hết thời gian chờ. Click lại để thử.';
        const btn = panel.querySelector('#tvp-login-vunven');
        if (btn) { btn.textContent = '🌐 Đăng nhập bằng vunven.vn'; btn.disabled = false; }
      }
    }, 5 * 60 * 1000);
  }

  function showAuthError(msg) {
    const el = panel.querySelector('#tvp-auth-error');
    if (el) {
      el.textContent = msg;
      el.classList.remove('tvp-hidden');
      setTimeout(() => el.classList.add('tvp-hidden'), 5000);
    }
  }

  // ==========================================
  // DASHBOARD
  // ==========================================
  function renderDashboard() {
    const plan = currentLicense?.plan || 'free';
    const features = currentLicense?.features || {};
    const displayName = currentLicense?.displayName || 'Free';

    panel.innerHTML = `
      <div class="tvp-header">
        <div class="tvp-header-title">
          <span class="tvp-logo">🔍</span>
          <span>Vun Vén Partner</span>
          <span class="tvp-badge tvp-badge-${plan}">${displayName}</span>
        </div>
        <div class="tvp-header-actions">
          <button id="tvp-settings-btn" class="tvp-btn-ghost" title="Settings">⚙️</button>
          <button id="tvp-close-btn" class="tvp-btn-ghost" title="Close">✕</button>
        </div>
      </div>
      <div class="tvp-tab-bar">
        <button class="tvp-tab active" data-tab="search">🔍 Tìm kiếm</button>
        <button class="tvp-tab ${!features.bulkCrawl ? 'tvp-locked' : ''}" data-tab="bulk">
          📋 Bulk ${!features.bulkCrawl ? '🔒' : ''}
        </button>
        <button class="tvp-tab ${!features.analytics ? 'tvp-locked' : ''}" data-tab="stats">
          📊 Phân tích ${!features.analytics ? '🔒' : ''}
        </button>
      </div>
      <div id="tvp-content" class="tvp-content">
        <!-- Tab content rendered here -->
      </div>
    `;

    // Close button
    panel.querySelector('#tvp-close-btn').addEventListener('click', hidePanel);

    // Settings
    panel.querySelector('#tvp-settings-btn').addEventListener('click', renderSettings);

    // Tab switching
    panel.querySelectorAll('.tvp-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;

        // Check locked
        if (tab.classList.contains('tvp-locked')) {
          renderUpgradePrompt(tabName);
          return;
        }

        panel.querySelectorAll('.tvp-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderTab(tabName);
      });
    });

    // Render first tab
    renderTab('search');
  }

  // ==========================================
  // TABS
  // ==========================================
  function renderTab(name) {
    const content = panel.querySelector('#tvp-content');
    switch (name) {
      case 'search': renderSearchTab(content); break;
      case 'bulk': renderBulkTab(content); break;
      case 'stats': renderStatsTab(content); break;
    }
  }

  // --- SEARCH TAB ---
  function renderSearchTab(container) {
    const features = currentLicense?.features || {};
    const maxSP = features.maxSPPerKW || 50;

    container.innerHTML = `
      <div class="tvp-search-bar">
        <input type="text" id="tvp-search-input" placeholder="Nhập từ khóa..." class="tvp-input tvp-flex1" />
        <select id="tvp-search-max" class="tvp-select">
          <option value="50">50 SP</option>
          ${maxSP >= 100 ? '<option value="100">100 SP</option>' : ''}
          ${maxSP >= 200 ? '<option value="200">200 SP</option>' : ''}
          ${maxSP >= 500 ? '<option value="500">500 SP</option>' : ''}
          ${maxSP >= 1000 || maxSP === -1 ? '<option value="1000">1000 SP</option>' : ''}
        </select>
        <button id="tvp-search-btn" class="tvp-btn-primary">Tìm</button>
      </div>
      <div id="tvp-search-progress" class="tvp-progress tvp-hidden">
        <div class="tvp-progress-bar"><div class="tvp-progress-fill" style="width:0%"></div></div>
        <span class="tvp-progress-text">0 SP</span>
      </div>
      <div id="tvp-search-kpi" class="tvp-kpi-grid tvp-hidden"></div>
      <div id="tvp-search-actions" class="tvp-actions tvp-hidden">
        <button id="tvp-export-csv" class="tvp-btn-accent tvp-small">📥 CSV</button>
        <span id="tvp-search-count" class="tvp-text-muted"></span>
      </div>
      <div id="tvp-search-table" class="tvp-table-wrap"></div>
    `;

    // Search handler
    const searchBtn = container.querySelector('#tvp-search-btn');
    const searchInput = container.querySelector('#tvp-search-input');

    const doSearch = async () => {
      const keyword = searchInput.value.trim();
      if (!keyword) return;

      // Check usage limit
      const limitCheck = await bgMsg({ type: 'LOG_USAGE', action: 'search', keyword, itemsCount: 0 });
      if (limitCheck && !limitCheck.success && limitCheck.data && !limitCheck.data.allowed) {
        alert(limitCheck.message || 'Hết lượt tìm kiếm hôm nay');
        return;
      }

      const maxItems = parseInt(container.querySelector('#tvp-search-max').value);
      searchBtn.disabled = true;
      searchBtn.textContent = '⏳';

      // Show progress
      const progress = container.querySelector('#tvp-search-progress');
      progress.classList.remove('tvp-hidden');

      try {
        const raw = await callPage('searchAll', { keyword, maxItems, delayMs: 1500, onProgress: true });

        // Parse with page-context parser
        // Since parser is in MAIN world, we need to call it there
        // But parsing is pure JS — we can do it here too
        allProducts = (raw || []).map((item, i) => parseProductLocal(item, i, keyword));

        // Update progress
        const fill = progress.querySelector('.tvp-progress-fill');
        fill.style.width = '100%';
        progress.querySelector('.tvp-progress-text').textContent = `${allProducts.length} SP`;

        // Render KPIs + table
        renderSearchKPIs(container, allProducts);
        renderProductTable(container, allProducts);

        // Show actions
        container.querySelector('#tvp-search-actions').classList.remove('tvp-hidden');
        container.querySelector('#tvp-search-count').textContent = `${allProducts.length} sản phẩm`;
      } catch (err) {
        alert('Lỗi: ' + err.message);
      }

      searchBtn.disabled = false;
      searchBtn.textContent = 'Tìm';
    };

    searchBtn.addEventListener('click', doSearch);
    searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });

    // Progress updates from page
    document.addEventListener('tvp-progress', (e) => {
      const { count, keyword: kw } = e.detail;
      const maxItems = parseInt(container.querySelector('#tvp-search-max')?.value || '50');
      const fill = container.querySelector('.tvp-progress-fill');
      const text = container.querySelector('.tvp-progress-text');
      if (fill) fill.style.width = `${Math.min(100, (count / maxItems) * 100)}%`;
      if (text) text.textContent = `${count} SP`;
    });

    // Export CSV
    container.querySelector('#tvp-export-csv')?.addEventListener('click', () => {
      if (!currentLicense?.features?.extExport) {
        alert('Cần gói Pro+ để export');
        return;
      }
      if (allProducts.length === 0) return;
      const keyword = searchInput.value.trim() || 'search';
      const date = new Date().toISOString().slice(0, 10);
      exportCSVLocal(allProducts, `vunven_partner_${keyword}_${date}.csv`);
    });
  }

  // --- BULK TAB ---
  function renderBulkTab(container) {
    container.innerHTML = `
      <div class="tvp-bulk-editor">
        <div class="tvp-bulk-header">
          <span class="tvp-text-muted">Danh sách từ khóa</span>
          <button id="tvp-bulk-add" class="tvp-btn-ghost tvp-small">+ Thêm</button>
        </div>
        <div id="tvp-bulk-list" class="tvp-bulk-list">
          <div class="tvp-bulk-row">
            <input type="text" placeholder="Từ khóa..." class="tvp-input tvp-flex1 tvp-bulk-kw" />
            <input type="number" value="50" min="1" max="1000" class="tvp-input tvp-w80 tvp-bulk-max" />
            <button class="tvp-btn-ghost tvp-small tvp-bulk-del">✕</button>
          </div>
        </div>
        <div class="tvp-bulk-settings">
          <label>Delay/page: <input type="number" id="tvp-bulk-delay-page" value="1500" min="500" class="tvp-input tvp-w80" />ms</label>
          <label>Delay/KW: <input type="number" id="tvp-bulk-delay-kw" value="3000" min="1000" class="tvp-input tvp-w80" />ms</label>
        </div>
        <div class="tvp-bulk-controls">
          <button id="tvp-bulk-start" class="tvp-btn-primary">🚀 Bắt đầu</button>
          <button id="tvp-bulk-stop" class="tvp-btn-ghost" disabled>⏹ Dừng</button>
        </div>
      </div>
      <div id="tvp-bulk-progress" class="tvp-hidden">
        <div id="tvp-bulk-keyword-list" class="tvp-bulk-progress-list"></div>
        <div id="tvp-bulk-footer" class="tvp-bulk-footer"></div>
      </div>
      <div id="tvp-bulk-results" class="tvp-hidden">
        <div class="tvp-actions">
          <button id="tvp-bulk-export" class="tvp-btn-accent tvp-small">📥 Export CSV</button>
          <span id="tvp-bulk-count" class="tvp-text-muted"></span>
        </div>
        <div id="tvp-bulk-table" class="tvp-table-wrap"></div>
      </div>
    `;

    let bulkProducts = [];
    let stopRequested = false;

    // Add keyword row
    container.querySelector('#tvp-bulk-add').addEventListener('click', () => {
      const list = container.querySelector('#tvp-bulk-list');
      const row = document.createElement('div');
      row.className = 'tvp-bulk-row';
      row.innerHTML = `
        <input type="text" placeholder="Từ khóa..." class="tvp-input tvp-flex1 tvp-bulk-kw" />
        <input type="number" value="50" min="1" max="1000" class="tvp-input tvp-w80 tvp-bulk-max" />
        <button class="tvp-btn-ghost tvp-small tvp-bulk-del">✕</button>
      `;
      list.appendChild(row);
    });

    // Delete row
    container.querySelector('#tvp-bulk-list').addEventListener('click', (e) => {
      if (e.target.classList.contains('tvp-bulk-del')) {
        const rows = container.querySelectorAll('.tvp-bulk-row');
        if (rows.length > 1) e.target.closest('.tvp-bulk-row').remove();
      }
    });

    // Start bulk
    container.querySelector('#tvp-bulk-start').addEventListener('click', async () => {
      const rows = container.querySelectorAll('.tvp-bulk-row');
      const keywords = [];
      rows.forEach(row => {
        const kw = row.querySelector('.tvp-bulk-kw').value.trim();
        const max = parseInt(row.querySelector('.tvp-bulk-max').value) || 50;
        if (kw) keywords.push({ keyword: kw, max });
      });
      if (!keywords.length) return;

      stopRequested = false;
      bulkProducts = [];
      container.querySelector('#tvp-bulk-start').disabled = true;
      container.querySelector('#tvp-bulk-stop').disabled = false;
      container.querySelector('#tvp-bulk-progress').classList.remove('tvp-hidden');

      const delayPage = parseInt(container.querySelector('#tvp-bulk-delay-page').value) || 1500;
      const delayKW = parseInt(container.querySelector('#tvp-bulk-delay-kw').value) || 3000;
      const progressList = container.querySelector('#tvp-bulk-keyword-list');
      const footer = container.querySelector('#tvp-bulk-footer');

      progressList.innerHTML = keywords.map((kw, i) =>
        `<div class="tvp-bulk-kw-row" id="tvp-bkw-${i}">
          <span class="tvp-bulk-status">⏳</span>
          <span class="tvp-bulk-kw-name">${kw.keyword}</span>
          <span class="tvp-bulk-kw-count">0/${kw.max}</span>
        </div>`
      ).join('');

      for (let i = 0; i < keywords.length; i++) {
        if (stopRequested) break;
        const { keyword, max } = keywords[i];
        const row = container.querySelector(`#tvp-bkw-${i}`);
        row.querySelector('.tvp-bulk-status').textContent = '🔄';

        try {
          const raw = await callPage('searchAll', { keyword, maxItems: max, delayMs: delayPage, onProgress: true });
          const parsed = (raw || []).map((item, j) => parseProductLocal(item, j, keyword));
          bulkProducts.push(...parsed);
          row.querySelector('.tvp-bulk-status').textContent = '✅';
          row.querySelector('.tvp-bulk-kw-count').textContent = `${parsed.length}/${max}`;
        } catch (err) {
          row.querySelector('.tvp-bulk-status').textContent = '❌';
          row.querySelector('.tvp-bulk-kw-count').textContent = err.message;
        }

        footer.textContent = `${bulkProducts.length} SP · ${i + 1}/${keywords.length} keywords`;

        if (i < keywords.length - 1 && !stopRequested) {
          await new Promise(r => setTimeout(r, delayKW));
        }
      }

      container.querySelector('#tvp-bulk-start').disabled = false;
      container.querySelector('#tvp-bulk-stop').disabled = true;

      if (bulkProducts.length > 0) {
        container.querySelector('#tvp-bulk-results').classList.remove('tvp-hidden');
        container.querySelector('#tvp-bulk-count').textContent = `${bulkProducts.length} sản phẩm`;
        renderProductTable(container.querySelector('#tvp-bulk-table'), bulkProducts, true);
      }
    });

    // Stop
    container.querySelector('#tvp-bulk-stop').addEventListener('click', () => {
      stopRequested = true;
    });

    // Export
    container.querySelector('#tvp-bulk-export')?.addEventListener('click', () => {
      if (bulkProducts.length === 0) return;
      const date = new Date().toISOString().slice(0, 10);
      exportCSVLocal(bulkProducts, `vunven_bulk_${bulkProducts.length}sp_${date}.csv`);
    });
  }

  // --- STATS TAB ---
  function renderStatsTab(container) {
    if (allProducts.length === 0) {
      container.innerHTML = `
        <div class="tvp-empty">
          <p>📊 Chưa có dữ liệu</p>
          <p class="tvp-text-muted">Tìm kiếm sản phẩm trước để xem phân tích</p>
        </div>
      `;
      return;
    }

    const stats = computeAnalyticsLocal(allProducts);
    if (!stats) return;

    container.innerHTML = `
      <div class="tvp-kpi-grid tvp-kpi-5">
        <div class="tvp-kpi"><span class="tvp-kpi-label">Tổng SP</span><span class="tvp-kpi-value">${stats.total}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Giá TB</span><span class="tvp-kpi-value">${formatPrice(stats.avgPrice)}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Rating TB</span><span class="tvp-kpi-value">${stats.avgRating}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">HH TB</span><span class="tvp-kpi-value">${stats.avgCommission}%</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Tổng bán</span><span class="tvp-kpi-value">${formatNumber(stats.totalSold)}</span></div>
      </div>
      <div class="tvp-kpi-grid tvp-kpi-5">
        <div class="tvp-kpi"><span class="tvp-kpi-label">Mall</span><span class="tvp-kpi-value">${stats.features.official}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Flash Sale</span><span class="tvp-kpi-value">${stats.features.flashSale}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Video</span><span class="tvp-kpi-value">${stats.features.hasVideo}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Free Ship</span><span class="tvp-kpi-value">${stats.features.freeShip}</span></div>
        <div class="tvp-kpi"><span class="tvp-kpi-label">Voucher</span><span class="tvp-kpi-value">${stats.features.voucher}</span></div>
      </div>
      <div class="tvp-charts-grid">
        <div class="tvp-chart-card">
          <h4>Phân bố HH</h4>
          ${renderBarChart(stats.commBuckets, 'var(--tvp-blue)')}
        </div>
        <div class="tvp-chart-card">
          <h4>Phân bố Giá</h4>
          ${renderBarChart(stats.priceBuckets, 'var(--tvp-green)')}
        </div>
        <div class="tvp-chart-card">
          <h4>Top 10 Shop</h4>
          ${renderRanking(stats.topShops, 'count', 'var(--tvp-amber)')}
        </div>
        <div class="tvp-chart-card">
          <h4>Khu vực</h4>
          ${renderRanking(stats.topLocations, 'count', 'var(--tvp-orange)')}
        </div>
      </div>
    `;
  }

  // ==========================================
  // SETTINGS
  // ==========================================
  function renderSettings() {
    const content = panel.querySelector('#tvp-content');
    content.innerHTML = `
      <div class="tvp-settings">
        <h3>Tài khoản</h3>
        <div class="tvp-settings-row">
          <span class="tvp-text-muted">Email</span>
          <span>${currentUser?.email || 'N/A'}</span>
        </div>
        <div class="tvp-settings-row">
          <span class="tvp-text-muted">Gói</span>
          <span class="tvp-badge tvp-badge-${currentLicense?.plan || 'free'}">${currentLicense?.displayName || 'Free'}</span>
        </div>
        ${currentLicense?.daysLeft != null ? `
        <div class="tvp-settings-row">
          <span class="tvp-text-muted">Còn lại</span>
          <span>${currentLicense.daysLeft} ngày</span>
        </div>` : ''}
        <div class="tvp-auth-divider"><span>License Key</span></div>
        <div class="tvp-license-input">
          <input type="text" id="tvp-settings-key" placeholder="TVP-XXXX-XXXX-XXXX" class="tvp-input tvp-mono" maxlength="18" />
          <button id="tvp-settings-activate" class="tvp-btn-accent">Kích hoạt</button>
        </div>
        <div id="tvp-settings-msg" class="tvp-hidden"></div>
        <button id="tvp-logout-btn" class="tvp-btn-danger tvp-full">Đăng xuất</button>
        <button id="tvp-back-btn" class="tvp-btn-ghost tvp-full">← Quay lại</button>
      </div>
    `;

    content.querySelector('#tvp-logout-btn').addEventListener('click', async () => {
      await bgMsg({ type: 'LOGOUT' });
      isAuthenticated = false;
      currentUser = null;
      currentLicense = null;
      renderAuthScreen();
    });

    content.querySelector('#tvp-back-btn').addEventListener('click', () => renderDashboard());

    content.querySelector('#tvp-settings-activate').addEventListener('click', async () => {
      const key = content.querySelector('#tvp-settings-key').value.trim().toUpperCase();
      if (!key) return;
      const msg = content.querySelector('#tvp-settings-msg');
      const res = await bgMsg({ type: 'ACTIVATE_LICENSE', licenseKey: key });
      msg.classList.remove('tvp-hidden');
      if (res?.success || res?.data?.plan) {
        msg.className = 'tvp-success';
        msg.textContent = `Kích hoạt thành công: ${res.data?.displayName || res.plan}`;
        currentLicense = await bgMsg({ type: 'VERIFY_LICENSE' });
        setTimeout(() => renderDashboard(), 1500);
      } else {
        msg.className = 'tvp-error';
        msg.textContent = res?.message || 'Kích hoạt thất bại';
      }
    });
  }

  // ==========================================
  // UPGRADE PROMPT
  // ==========================================
  function renderUpgradePrompt(tabName) {
    const content = panel.querySelector('#tvp-content');
    content.innerHTML = `
      <div class="tvp-upgrade">
        <h3>🔒 Cần gói Pro+</h3>
        <p class="tvp-text-muted">Nâng cấp để mở khóa tính năng này</p>
        <div class="tvp-plans">
          <div class="tvp-plan-card tvp-plan-highlight">
            <h4>Pro</h4>
            <p class="tvp-plan-price">199k/tháng</p>
            <ul><li>100 searches/ngày</li><li>Bulk Crawler + Export</li><li>Phân tích</li><li>5 Landing Pages</li></ul>
          </div>
          <div class="tvp-plan-card">
            <h4>Ultra</h4>
            <p class="tvp-plan-price">499k/tháng</p>
            <ul><li>Unlimited tất cả</li><li>5 thiết bị</li><li>API không giới hạn</li></ul>
          </div>
        </div>
        <a href="https://vunven.vn/partner" target="_blank" class="tvp-btn-primary tvp-full">Mua key tại vunven.vn</a>
      </div>
    `;
  }

  // ==========================================
  // RENDER HELPERS
  // ==========================================

  function renderSearchKPIs(container, products) {
    const kpiEl = container.querySelector('#tvp-search-kpi');
    if (!kpiEl || !products.length) return;

    const avg = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const prices = products.map(p => p.price).filter(p => p > 0);
    const ratings = products.map(p => p.ratingStar).filter(r => r > 0);
    const comms = products.map(p => p.sellerPct).filter(c => c > 0);

    kpiEl.classList.remove('tvp-hidden');
    kpiEl.innerHTML = `
      <div class="tvp-kpi"><span class="tvp-kpi-label">Tổng SP</span><span class="tvp-kpi-value">${products.length}</span></div>
      <div class="tvp-kpi"><span class="tvp-kpi-label">Giá TB</span><span class="tvp-kpi-value">${formatPrice(Math.round(avg(prices)))}</span></div>
      <div class="tvp-kpi"><span class="tvp-kpi-label">Rating TB</span><span class="tvp-kpi-value">${avg(ratings).toFixed(1)}</span></div>
      <div class="tvp-kpi"><span class="tvp-kpi-label">HH TB</span><span class="tvp-kpi-value">${avg(comms).toFixed(1)}%</span></div>
    `;
  }

  function renderProductTable(container, products, isBulk = false) {
    const tableEl = typeof container === 'string'
      ? panel.querySelector(container)
      : (container.id === 'tvp-bulk-table' ? container : container.querySelector('#tvp-search-table'));
    if (!tableEl) return;

    if (!products.length) {
      tableEl.innerHTML = '<p class="tvp-text-muted tvp-center">Không có kết quả</p>';
      return;
    }

    const rows = products.slice(0, 200).map(p => `
      <tr>
        <td>${p.rank}</td>
        <td><img src="${p.image || ''}" class="tvp-thumb" loading="lazy" /></td>
        <td class="tvp-name" title="${p.name}">${p.name.slice(0, 60)}${p.name.length > 60 ? '...' : ''}</td>
        <td class="tvp-price">${formatPrice(p.price)}</td>
        <td class="tvp-comm">${p.sellerHH || '-'}</td>
        <td>${formatNumber(p.sold)}</td>
        <td>${p.ratingStar ? p.ratingStar.toFixed(1) : '-'}</td>
        <td class="tvp-shop">${p.shopName.slice(0, 20)}</td>
        ${isBulk ? `<td>${p.keyword}</td>` : ''}
      </tr>
    `).join('');

    tableEl.innerHTML = `
      <table class="tvp-table">
        <thead><tr>
          <th>#</th><th></th><th>Sản phẩm</th><th>Giá</th><th>HH</th><th>Bán</th><th>⭐</th><th>Shop</th>
          ${isBulk ? '<th>Keyword</th>' : ''}
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${products.length > 200 ? `<p class="tvp-text-muted tvp-center">Hiển thị 200/${products.length} SP</p>` : ''}
    `;
  }

  function renderBarChart(data, color) {
    const entries = Object.entries(data);
    const max = Math.max(...entries.map(([, v]) => v), 1);
    return `<div class="tvp-bar-chart">${entries.map(([label, value]) => `
      <div class="tvp-bar-row">
        <span class="tvp-bar-label">${label}</span>
        <div class="tvp-bar-track">
          <div class="tvp-bar-fill" style="width:${(value / max) * 100}%;background:${color}"></div>
          <span class="tvp-bar-value">${value}</span>
        </div>
      </div>
    `).join('')}</div>`;
  }

  function renderRanking(items, valueKey, color) {
    const max = Math.max(...items.map(i => i[valueKey]), 1);
    return `<div class="tvp-bar-chart">${items.map((item, i) => `
      <div class="tvp-bar-row">
        <span class="tvp-bar-label">${i + 1}. ${item.name?.slice(0, 15) || 'N/A'}</span>
        <div class="tvp-bar-track">
          <div class="tvp-bar-fill" style="width:${(item[valueKey] / max) * 100}%;background:${color}"></div>
          <span class="tvp-bar-value">${item[valueKey]}</span>
        </div>
      </div>
    `).join('')}</div>`;
  }

  // ==========================================
  // LOCAL PARSERS (same logic as parser.js but runs in ISOLATED world)
  // ==========================================
  function parseProductLocal(raw, index, keyword) {
    const o = raw;
    const d = o.batch_item_for_item_card_full || {};
    const ir = d.item_rating || {};
    const pp = (p) => p ? parseInt(p) / 100000 : 0;
    const pc = (s) => s ? parseFloat(String(s).replace(',', '.').replace('%', '')) : 0;

    return {
      keyword, rank: index + 1,
      itemId: o.item_id, shopId: d.shopid,
      name: d.name || '', brand: d.brand || '',
      image: d.image ? `https://down-vn.img.susercontent.com/file/${d.image}_tn` : null,
      categoryId: d.catid,
      shopName: d.shop_name || '', shopRating: d.shop_rating || 0,
      shopLocation: d.shop_location || '',
      isOfficial: d.is_official_shop || false, isVerified: d.shopee_verified || false,
      price: pp(d.price || d.price_min), priceOriginal: pp(d.price_before_discount),
      discount: d.raw_discount || 0,
      sold: d.sold || 0, soldText: d.sold_text || '0',
      historicalSold: d.historical_sold || 0, historicalSoldText: d.historical_sold_text || '0',
      stock: d.stock || 0,
      sellerHH: o.seller_commission_rate || '', sellerPct: pc(o.seller_commission_rate),
      defaultHH: o.default_commission_rate || '', maxHH: o.max_commission_rate || '',
      campaignHH: o.invited_campaign_offer_card?.shop_commission_rate || '',
      ratingStar: ir.rating_star || 0, ratingTotal: ir.rating_count?.[0] || 0,
      ratingImage: ir.rcount_with_image || 0, ratingText: ir.rcount_with_context || 0,
      hasVideo: (d.video_info_list?.length || 0) > 0,
      isFlashSale: d.is_on_flash_sale || false,
      freeShipping: d.show_free_shipping || false, cod: d.can_use_cod || false,
      isFreeSample: o.is_free_sample || false,
      voucher: d.voucher_info?.label || '',
      bundle: d.bundle_deal_info?.bundle_deal_label || '',
      addon: d.add_on_deal_info?.add_on_deal_label || '',
      variants: d.tier_variations?.filter(t => t.name)?.map(t => `${t.name}(${t.options?.length})`).join(', ') || '',
      liked: d.liked_count || 0, comments: d.cmt_count || 0,
      ageInDays: d.ctime ? Math.floor((Date.now() / 1000 - d.ctime) / 86400) : null,
      productLink: o.product_link || '', affLink: o.long_link || '',
      estRevenue: (d.sold || 0) * pp(d.price || d.price_min),
      estCommission: (d.sold || 0) * pp(d.price || d.price_min) * pc(o.seller_commission_rate) / 100,
    };
  }

  function computeAnalyticsLocal(products) {
    if (!products.length) return null;
    const avg = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const prices = products.map(p => p.price).filter(p => p > 0);
    const ratings = products.map(p => p.ratingStar).filter(r => r > 0);
    const comms = products.map(p => p.sellerPct).filter(c => c > 0);

    const commBuckets = { '0-5%': 0, '5-10%': 0, '10-15%': 0, '15-20%': 0, '20%+': 0 };
    products.forEach(p => {
      const c = p.sellerPct;
      if (c <= 5) commBuckets['0-5%']++; else if (c <= 10) commBuckets['5-10%']++;
      else if (c <= 15) commBuckets['10-15%']++; else if (c <= 20) commBuckets['15-20%']++;
      else commBuckets['20%+']++;
    });

    const priceBuckets = {};
    products.forEach(p => {
      let l; if (p.price < 50000) l = '< 50k'; else if (p.price < 100000) l = '50k-100k';
      else if (p.price < 200000) l = '100k-200k'; else if (p.price < 500000) l = '200k-500k';
      else if (p.price < 1000000) l = '500k-1M'; else l = '> 1M';
      priceBuckets[l] = (priceBuckets[l] || 0) + 1;
    });

    const shopCount = {};
    products.forEach(p => { if (p.shopName) shopCount[p.shopName] = (shopCount[p.shopName] || 0) + 1; });
    const topShops = Object.entries(shopCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));

    const locCount = {};
    products.forEach(p => { const loc = p.shopLocation || 'N/A'; locCount[loc] = (locCount[loc] || 0) + 1; });
    const topLocations = Object.entries(locCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));

    return {
      total: products.length,
      avgPrice: Math.round(avg(prices)),
      avgRating: parseFloat(avg(ratings).toFixed(2)),
      avgCommission: parseFloat(avg(comms).toFixed(2)),
      totalSold: products.reduce((s, p) => s + p.sold, 0),
      commBuckets, priceBuckets, topShops, topLocations,
      features: {
        official: products.filter(p => p.isOfficial).length,
        flashSale: products.filter(p => p.isFlashSale).length,
        hasVideo: products.filter(p => p.hasVideo).length,
        freeShip: products.filter(p => p.freeShipping).length,
        voucher: products.filter(p => p.voucher).length,
      },
    };
  }

  function exportCSVLocal(products, filename) {
    const H = ['keyword','stt','itemId','name','brand','shop','shopRating','shopLocation','isOfficial','isVerified','price','priceOriginal','discount','sold','soldText','historicalSold','historicalSoldText','stock','sellerHH','defaultHH','maxHH','campaignHH','rating','totalReview','reviewImage','reviewText','hasVideo','flashSale','freeShip','cod','voucher','variants','liked','comments','category','productLink','affLink'];
    const esc = (v) => { const s = String(v ?? ''); return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = [H.join(',')];
    for (const p of products) {
      rows.push([esc(p.keyword),p.rank,p.itemId,esc(p.name),esc(p.brand),esc(p.shopName),p.shopRating,esc(p.shopLocation),p.isOfficial,p.isVerified,p.price,p.priceOriginal,p.discount,p.sold,esc(p.soldText),p.historicalSold,esc(p.historicalSoldText),p.stock,esc(p.sellerHH),esc(p.defaultHH),esc(p.maxHH),esc(p.campaignHH),p.ratingStar,p.ratingTotal,p.ratingImage,p.ratingText,p.hasVideo,p.isFlashSale,p.freeShipping,p.cod,esc(p.voucher),esc(p.variants),p.liked,p.comments,p.categoryId,esc(p.productLink),esc(p.affLink)].join(','));
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  // ==========================================
  // FORMAT HELPERS
  // ==========================================
  function formatPrice(n) {
    if (!n) return '0đ';
    return new Intl.NumberFormat('vi-VN').format(Math.round(n)) + 'đ';
  }

  function formatNumber(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  }

})();
