/**
 * Content script — runs on affiliate.shopee.vn
 * Injects floating panel for leaderboard crawling
 */

(function() {
  'use strict';

  const PANEL_ID = 'vunven-admin-panel';
  let panelVisible = false;
  let isLoggedIn = false;
  let categories = [];

  // Bridge: content script (ISOLATED) ↔ shopee-api.js (MAIN world) via postMessage
  let _msgId = 0;
  const _pending = new Map();

  function callMainWorld(fn, args) {
    return new Promise((resolve, reject) => {
      const id = ++_msgId;
      _pending.set(id, { resolve, reject });
      window.postMessage({ __tvCall: true, id, fn, args }, '*');
      setTimeout(() => {
        if (_pending.has(id)) { _pending.delete(id); reject(new Error('Timeout')); }
      }, 60000);
    });
  }

  window.addEventListener('message', (e) => {
    if (e.data?.__tvResult) {
      const p = _pending.get(e.data.id);
      if (p) {
        _pending.delete(e.data.id);
        e.data.error ? p.reject(new Error(e.data.error)) : p.resolve(e.data.data);
      }
    }
  });

  // Inject floating button
  function createFloatingButton() {
    const btn = document.createElement('div');
    btn.id = 'vunven-admin-btn';
    btn.innerHTML = '📊';
    btn.title = 'Vun Vén Admin — Leaderboard Crawler';
    btn.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; z-index: 99999;
      width: 56px; height: 56px; border-radius: 50%;
      background: linear-gradient(135deg, #f97316, #ea580c);
      color: white; font-size: 24px; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(249,115,22,0.4);
      transition: transform 0.2s;
    `;
    btn.addEventListener('mouseenter', () => btn.style.transform = 'scale(1.1)');
    btn.addEventListener('mouseleave', () => btn.style.transform = 'scale(1)');
    btn.addEventListener('click', togglePanel);
    document.body.appendChild(btn);
  }

  function togglePanel() {
    const existing = document.getElementById(PANEL_ID);
    if (existing) {
      existing.style.display = existing.style.display === 'none' ? 'block' : 'none';
      panelVisible = !panelVisible;
      return;
    }
    createPanel();
    panelVisible = true;
  }

  function createPanel() {
    const panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.innerHTML = `
      <div class="tv-panel-header">
        <span>📊 Vun Vén Admin</span>
        <button id="tv-close-btn" style="background:none;border:none;color:white;font-size:18px;cursor:pointer">✕</button>
      </div>
      <div class="tv-panel-body">
        <div id="tv-auth-section">
          <p style="font-size:11px;color:#6b7280;margin:0 0 8px">Dán API Token từ VunVen (Cài đặt → API Token)</p>
          <input id="tv-token" type="text" placeholder="Dán API token ở đây..." />
          <button id="tv-login-btn">Xác thực</button>
          <div id="tv-auth-status"></div>
        </div>
        <div id="tv-crawl-section" style="display:none">
          <div id="tv-user-info"></div>
          <div class="tv-form-row">
            <select id="tv-type">
              <option value="BestSelling">Best Selling</option>
              <option value="Trending">Trending</option>
            </select>
            <select id="tv-time">
              <option value="30Day">30 ngày</option>
              <option value="7Day">7 ngày</option>
              <option value="Daily">Hôm nay</option>
            </select>
          </div>
          <div class="tv-form-row">
            <select id="tv-channel">
              <option value="All">Tất cả</option>
              <option value="Live">Shopee Live</option>
              <option value="Video">Video</option>
              <option value="Social">Mạng xã hội</option>
            </select>
            <select id="tv-category">
              <option value="">Tất cả danh mục</option>
            </select>
          </div>
          <button id="tv-crawl-btn">🔍 Crawl Leaderboard</button>
          <button id="tv-crawl-all-btn">⚡ Crawl tất cả combo</button>
          <div style="display:flex;align-items:center;gap:8px;margin-top:4px">
            <label style="font-size:11px;color:#6b7280;flex:1">⏰ Auto-crawl mỗi 24h</label>
            <input type="checkbox" id="tv-auto-crawl" style="width:16px;height:16px;cursor:pointer" />
          </div>
          <div id="tv-progress" style="display:none">
            <div class="tv-progress-bar"><div id="tv-progress-fill"></div></div>
            <div id="tv-progress-text"></div>
          </div>
          <div id="tv-result" style="display:none">
            <div id="tv-result-summary"></div>
            <button id="tv-submit-btn">📤 Gửi về VunVen</button>
          </div>
          <div id="tv-log"></div>
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    // Bind events (cannot use inline onclick in content script isolated world)
    document.getElementById('tv-close-btn').addEventListener('click', () => panel.style.display = 'none');
    document.getElementById('tv-login-btn').addEventListener('click', () => doLogin());
    document.getElementById('tv-crawl-btn').addEventListener('click', () => doCrawl());
    document.getElementById('tv-crawl-all-btn').addEventListener('click', () => doCrawlAll());
    document.getElementById('tv-submit-btn').addEventListener('click', () => doSubmit());
    document.getElementById('tv-auto-crawl').addEventListener('change', (e) => {
      const enabled = e.target.checked;
      chrome.runtime.sendMessage({ action: 'setAutoCrawl', enabled });
      log(enabled ? '⏰ Auto-crawl BẬT (mỗi 24h)' : '⏰ Auto-crawl TẮT');
    });

    checkAuth();
    loadCategories();
    // Restore auto-crawl state
    chrome.runtime.sendMessage({ action: 'getAutoCrawl' }, (res) => {
      const cb = document.getElementById('tv-auto-crawl');
      if (cb && res?.enabled) cb.checked = true;
    });
  }

  let crawledData = null;

  async function checkAuth() {
    const response = await new Promise(resolve => chrome.runtime.sendMessage({ action: 'checkAuth' }, resolve));
    if (response?.success) {
      isLoggedIn = true;
      showCrawlSection(response.user);
    }
  }

  async function loadCategories() {
    try {
      categories = await callMainWorld('fetchCategories', []);
      const select = document.getElementById('tv-category');
      if (select) {
        categories.forEach(cat => {
          const opt = document.createElement('option');
          opt.value = cat.l1BeCatId;
          opt.textContent = cat.name;
          select.appendChild(opt);
        });
      }
    } catch (e) {
      log('⚠️ Không tải được danh mục: ' + e.message);
    }
  }

  function showCrawlSection(user) {
    const authSection = document.getElementById('tv-auth-section');
    const crawlSection = document.getElementById('tv-crawl-section');
    const userInfo = document.getElementById('tv-user-info');
    if (authSection) authSection.style.display = 'none';
    if (crawlSection) crawlSection.style.display = 'block';
    if (userInfo) userInfo.innerHTML = `<span style="color:#22c55e">✓</span> ${user?.fullName || user?.email || 'Admin'}`;
  }

  function log(msg) {
    const logEl = document.getElementById('tv-log');
    if (logEl) {
      const line = document.createElement('div');
      line.className = 'tv-log-line';
      line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
      logEl.prepend(line);
      // Keep max 50 lines
      while (logEl.children.length > 50) logEl.removeChild(logEl.lastChild);
    }
  }

  function updateProgress(pct, text) {
    const fill = document.getElementById('tv-progress-fill');
    const txt = document.getElementById('tv-progress-text');
    const container = document.getElementById('tv-progress');
    if (container) container.style.display = 'block';
    if (fill) fill.style.width = `${pct}%`;
    if (txt) txt.textContent = text;
  }

  // Panel actions
  async function doLogin() {
    const token = document.getElementById('tv-token')?.value?.trim();
    const status = document.getElementById('tv-auth-status');
    if (!token) { if (status) status.textContent = 'Vui lòng dán API token'; return; }
    if (status) status.textContent = 'Đang xác thực...';
    try {
      const res = await new Promise(resolve => chrome.runtime.sendMessage({ action: 'loginWithToken', token }, resolve));
      if (res?.success) {
        isLoggedIn = true;
        showCrawlSection(res.user);
        log('✅ Xác thực thành công');
      } else {
        if (status) status.textContent = res?.error || 'Token không hợp lệ';
      }
    } catch (e) {
      if (status) status.textContent = e.message;
    }
  }

  async function doCrawl() {
    const type = document.getElementById('tv-type')?.value || 'BestSelling';
    const time = document.getElementById('tv-time')?.value || '30Day';
    const channel = document.getElementById('tv-channel')?.value || 'All';
    const categoryIdRaw = document.getElementById('tv-category')?.value || '';
    const categoryId = categoryIdRaw || '0'; // Shopee requires "0" for all, not empty
    const categoryName = categories.find(c => c.l1BeCatId === categoryIdRaw)?.name || '';

    log(`🔍 Crawling ${type} / ${time} / ${channel}${categoryId ? ' / ' + categoryName : ''}...`);
    const resultEl = document.getElementById('tv-result');
    if (resultEl) resultEl.style.display = 'none';

    try {
      // Listen for progress from MAIN world
      const progressHandler = (e) => {
        if (e.data?.__tvProgress) {
          const p = e.data.progress;
          if (p.status === 'fetching') {
            updateProgress(Math.min(p.offset, 100), `Trang ${p.page}... (${p.total} SP)`);
          } else {
            updateProgress(100, `Hoàn tất: ${p.total} sản phẩm`);
          }
        }
      };
      window.addEventListener('message', progressHandler);

      const rawOffers = await callMainWorld('fetchAllLeaderboard', [
        { leaderboardType: type, timeWindow: time, channel, categoryId }
      ]);

      window.removeEventListener('message', progressHandler);

      // Parser runs in MAIN world too, but raw offers are plain objects — parse here
      const parsedOffers = rawOffers; // Already raw offer objects from Shopee
      crawledData = {
        leaderboardType: type,
        timeWindow: time,
        channel,
        categoryId: categoryId || undefined,
        categoryName: categoryName || undefined,
        offers: parsedOffers,
        crawledAt: new Date().toISOString(),
      };

      log(`✅ Crawled ${parsedOffers.length} sản phẩm`);

      const summaryEl = document.getElementById('tv-result-summary');
      if (resultEl) resultEl.style.display = 'block';
      if (summaryEl) {
        const avgPrice = parsedOffers.reduce((a, o) => a + (o.price?.current || 0), 0) / (parsedOffers.length || 1);
        summaryEl.innerHTML = `
          <div><strong>${parsedOffers.length}</strong> SP</div>
          <div>Giá TB: <strong>${Math.round(avgPrice).toLocaleString()}đ</strong></div>
          <div>Bán: <strong>${parsedOffers.reduce((a, o) => a + (o.sales?.period || 0), 0).toLocaleString()}</strong></div>
        `;
      }
    } catch (e) {
      log(`❌ Lỗi: ${e.message}`);
      updateProgress(0, 'Lỗi crawl');
    }
  }

  async function doCrawlAll() {
    const types = ['BestSelling', 'Trending'];
    const times = ['Daily', '7Day', '30Day'];
    const channels = ['All', 'Live', 'Video', 'Social']; // All 4 channels now work with correct enum names
    const cats = [
      { id: '0', name: 'Tất cả' },
      { id: '100629', name: 'Bách Hóa Online' }, { id: '100001', name: 'Sức Khỏe' },
      { id: '100636', name: 'Giặt Giũ & Nhà Cửa' }, { id: '100011', name: 'Thời Trang Nam' },
      { id: '100630', name: 'Sắc Đẹp' }, { id: '100633', name: 'TT Trẻ Em' },
      { id: '100631', name: 'Thú Cưng' }, { id: '100016', name: 'Túi Ví Nữ' },
      { id: '100643', name: 'Nhà Sách' }, { id: '100635', name: 'Máy Ảnh' },
      { id: '100535', name: 'Điện Tử' }, { id: '100009', name: 'Phụ Kiện Nữ' },
      { id: '100640', name: 'Xe cộ' }, { id: '100634', name: 'Game' },
      { id: '100010', name: 'Điện Gia Dụng' }, { id: '100632', name: 'Đồ Chơi' },
      { id: '100637', name: 'Thể Thao' }, { id: '100642', name: 'Voucher' },
      { id: '100017', name: 'Thời Trang Nữ' }, { id: '100012', name: 'Giày Nam' },
      { id: '100013', name: 'ĐT & Phụ Kiện' }, { id: '100015', name: 'PK Du lịch' },
      { id: '100639', name: 'Sưu tầm' }, { id: '100534', name: 'Đồng Hồ' },
      { id: '100532', name: 'Giày Nữ' }, { id: '100533', name: 'Balo Nam' },
      { id: '100644', name: 'Laptop' },
    ];

    // 2 types × 3 times × 4 channels × 28 cats = 672 combos
    const combos = [];
    for (const type of types) {
      for (const time of times) {
        for (const ch of channels) {
          for (const cat of cats) {
            combos.push({ type, time, channel: ch, catId: cat.id, catName: cat.name });
          }
        }
      }
    }

    const total = combos.length;
    log(`⚡ Bắt đầu crawl ${total} combo (${types.length} types × ${times.length} times × ${channels.length} channels)...`);

    let done = 0;
    let errors = 0;
    let skipped = 0;

    for (const combo of combos) {
      done++;
      const catLabel = combo.catName || 'All';
      const label = `${combo.type}/${combo.time}/${combo.channel}/${catLabel}`;
      if (done % 10 === 1 || done === total) {
        log(`[${done}/${total}] 🔍 ${label}...`);
      }
      updateProgress((done / total) * 100, `${done}/${total}: ${label}`);

      // Set UI filters
      document.getElementById('tv-type').value = combo.type;
      document.getElementById('tv-time').value = combo.time;
      document.getElementById('tv-channel').value = combo.channel;
      document.getElementById('tv-category').value = combo.catId === '0' ? '' : combo.catId;

      try {
        await doCrawl();
        if (crawledData && crawledData.offers.length > 0) {
          await doSubmit();
        } else {
          skipped++;
        }
      } catch (e) {
        errors++;
      }

      // Delay between combos
      await new Promise(r => setTimeout(r, 1000));
    }

    const success = done - errors - skipped;
    log(`🎉 Hoàn tất! ${success} gửi, ${skipped} bỏ qua (0 SP), ${errors} lỗi / ${total} combo`);
    updateProgress(100, `Hoàn tất ${success}/${total}`);
  }

  async function doSubmit() {
    if (!crawledData) { log('⚠️ Chưa crawl data'); return; }
    log('📤 Đang gửi về VunVen...');
    try {
      const res = await new Promise(resolve =>
        chrome.runtime.sendMessage({ action: 'submitLeaderboard', data: crawledData }, resolve)
      );
      if (res?.success || res?.data) {
        const d = res.data || res;
        log(`✅ Đã gửi! Snapshot: ${d.snapshotId || 'OK'}, ${d.totalProducts || crawledData.offers.length} SP`);
        crawledData = null;
      } else {
        log(`❌ Gửi thất bại: ${res?.error || res?.message || 'Unknown error'}`);
      }
    } catch (e) {
      log(`❌ Lỗi: ${e.message}`);
    }
  }

  // Listen for auto-crawl from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'autoCrawl') {
      doCrawlAll();
    }
  });

  // Init
  createFloatingButton();
})();
