// VunVen Chrome Extension - Popup Script (Flat White Design)

const API_BASE = 'https://api.vunven.vn';

// Platform configurations
const PLATFORMS = {
  shopee: {
    name: 'Shopee',
    icon: '🛒',
    patterns: [/shopee\.vn/i],
    maxHoàn hạt gạo: '10%',
    text: 'Phát hiện ưu đãi hoàn hạt gạo Shopee lên đến 10%',
  },
  tiktok: {
    name: 'TikTok Shop',
    icon: '🎵',
    patterns: [/tiktok\.com/i, /shop\.tiktok/i],
    maxHoàn hạt gạo: '8%',
    text: 'Phát hiện ưu đãi hoàn hạt gạo TikTok Shop lên đến 8%',
  },
  lazada: {
    name: 'Lazada',
    icon: '🔵',
    patterns: [/lazada\.vn/i],
    maxHoàn hạt gạo: '5%',
    text: 'Phát hiện ưu đãi hoàn hạt gạo Lazada lên đến 5%',
  },
};

// State
let currentUser = null;
let currentTab = null;
let currentPlatform = null;
let apiToken = null;

// DOM Elements
const $ = (selector) => document.querySelector(selector);

const elements = {
  // Stats
  balanceValue: $('#balance-value'),
  rankValue: $('#rank-value'),
  coinValue: $('#coin-value'),
  
  // User Card
  userCard: $('#user-card'),
  userAvatar: $('#user-avatar'),
  avatarImg: $('#avatar-img'),
  userName: $('#user-name'),
  userEmail: $('#user-email'),
  userStatus: $('#user-status'),
  
  // Platform Detection
  platformCard: $('#platform-card'),
  platformIcon: $('#platform-icon'),
  detectionText: $('#detection-text'),
  
  // Sections
  loginSection: $('#login-section'),
  mainSection: $('#main-section'),
  
  // Login
  btnLogin: $('#btn-login'),
  
  // Main
  btnCreateLink: $('#btn-create-link'),
  linkResult: $('#link-result'),
  affiliateLink: $('#affiliate-link'),
  btnCopy: $('#btn-copy'),
  
  // Quick Settings
  settingAutoInject: $('#setting-auto-inject'),
  settingPriceAlert: $('#setting-price-alert'),
  
  // Settings Modal
  settingsOverlay: $('#settings-overlay'),
  btnSettings: $('#btn-settings'),
  btnCloseSettings: $('#btn-close-settings'),
  settingsAvatar: $('#settings-avatar'),
  settingsName: $('#settings-name'),
  accountEmail: $('#account-email'),
  refCode: $('#ref-code'),
  memberRank: $('#member-rank'),
  settingAutoInject2: $('#setting-auto-inject-2'),
  settingPriceAlert2: $('#setting-price-alert-2'),
  btnLogout: $('#btn-logout'),
  
  // Wrapped elements
  btnShopeeWrapped: $('#btn-shopee-wrapped'),
  wrappedOverlay: $('#wrapped-overlay'),
  wrappedProgress: $('#wrapped-progress'),
  btnCloseWrapped: $('#btn-close-wrapped'),
  btnWrappedRetry: $('#btn-retry-wrapped'),
  // Progress elements
  circularProgress: $('#circular-progress'),
  progressRingFill: $('#progress-ring-fill'),
  progressPercent: $('#progress-percent'),
  progressStatus: $('#progress-status'),
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await checkAuth();
  await detectCurrentPage();
  setupEventListeners();
});

// Load settings
async function loadSettings() {
  const settings = await chrome.storage.local.get(['autoInject', 'priceAlert', 'apiToken']);
  
  const autoInject = settings.autoInject !== false;
  const priceAlert = settings.priceAlert || false;
  
  [elements.settingAutoInject, elements.settingAutoInject2].forEach(el => {
    if (el) el.checked = autoInject;
  });
  
  [elements.settingPriceAlert, elements.settingPriceAlert2].forEach(el => {
    if (el) el.checked = priceAlert;
  });
  
  apiToken = settings.apiToken || null;
}

// Check authentication
async function checkAuth() {
  const data = await chrome.storage.local.get(['apiToken', 'user']);
  apiToken = data.apiToken;
  
  if (apiToken) {
    // First try to use cached user data
    if (data.user) {
      currentUser = data.user;
      showLoggedInState();
      
      // Then refresh in background (don't block UI)
      refreshUserInBackground();
      return;
    }
    
    // No cached user, try to fetch
    try {
      const response = await fetch(`${API_BASE}/api/v1/extension/me`, {
        headers: { 'X-API-Token': apiToken },
      });
      
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          currentUser = result.data;
          await chrome.storage.local.set({ user: currentUser });
          showLoggedInState();
          return;
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    }
    
    // Token invalid - clear it
    await chrome.storage.local.remove(['apiToken', 'user']);
    apiToken = null;
  }
  
  showLoggedOutState();
}

// Refresh user data in background without blocking
async function refreshUserInBackground() {
  try {
    const response = await fetch(`${API_BASE}/api/v1/extension/me`, {
      headers: { 'X-API-Token': apiToken },
    });
    
    if (response.ok) {
      const result = await response.json();
      if (result.success && result.data) {
        currentUser = result.data;
        await chrome.storage.local.set({ user: currentUser });
        // Update UI with fresh data
        showLoggedInState();
      }
    }
  } catch (error) {
    console.log('Background refresh failed, using cached data');
  }
}

// Detect current page
async function detectCurrentPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTab = tab;
    
    if (!tab?.url) {
      updatePlatformDisplay(null);
      return;
    }
    
    for (const [key, platform] of Object.entries(PLATFORMS)) {
      if (platform.patterns.some(p => p.test(tab.url))) {
        currentPlatform = { key, ...platform };
        updatePlatformDisplay(currentPlatform);
        return;
      }
    }
    
    updatePlatformDisplay(null);
  } catch (error) {
    console.error('Error detecting page:', error);
    updatePlatformDisplay(null);
  }
}

// Update platform display
function updatePlatformDisplay(platform) {
  if (platform) {
    elements.platformIcon.textContent = platform.icon;
    elements.detectionText.textContent = platform.text;
    elements.platformCard.classList.remove('unsupported');
    elements.btnCreateLink.disabled = !currentUser;
  } else {
    elements.platformIcon.textContent = '❓';
    elements.detectionText.textContent = 'Trang này không hỗ trợ hoàn hạt gạo';
    elements.platformCard.classList.add('unsupported');
    elements.btnCreateLink.disabled = true;
  }
}

// Show logged in state
function showLoggedInState() {
  elements.loginSection.classList.add('hidden');
  elements.mainSection.classList.remove('hidden');
  
  const displayName = currentUser?.displayName || currentUser?.fullName || currentUser?.email?.split('@')[0] || 'User';
  const email = currentUser?.email || '';
  const balance = currentUser?.availableBalance || currentUser?.totalCashback || 0;
  const avatar = currentUser?.avatar;
  const rank = currentUser?.rankName || currentUser?.rank?.name || 'Tập Sự';
  const coin = currentUser?.coinBalance || currentUser?.coins || 0;
  const refCode = currentUser?.referralCode || '-';
  
  // Update stats
  elements.balanceValue.textContent = formatCurrency(balance);
  elements.rankValue.textContent = rank;
  elements.coinValue.textContent = formatNumber(coin);
  
  // Update user card
  elements.userName.textContent = displayName;
  elements.userEmail.textContent = email;
  elements.userStatus.querySelector('.status-dot').classList.add('online');
  
  if (avatar) {
    elements.avatarImg.src = avatar;
  }
  
  // Update settings modal
  if (elements.settingsName) elements.settingsName.textContent = displayName;
  if (elements.accountEmail) elements.accountEmail.textContent = email;
  if (elements.refCode) elements.refCode.textContent = refCode;
  if (elements.memberRank) elements.memberRank.textContent = rank;
  if (elements.settingsAvatar && avatar) elements.settingsAvatar.src = avatar;
  
  // Enable create button if on supported platform
  if (currentPlatform) {
    elements.btnCreateLink.disabled = false;
  }
}

// Show logged out state
function showLoggedOutState() {
  elements.loginSection.classList.remove('hidden');
  elements.mainSection.classList.add('hidden');
  
  // Reset stats
  elements.balanceValue.textContent = '0đ';
  elements.rankValue.textContent = 'Tập Sự';
  elements.coinValue.textContent = '0';
  
  // Reset user card
  elements.userName.textContent = 'Chưa đăng nhập';
  elements.userEmail.textContent = 'Đăng nhập để nhận hạt gạo thưởng';
  elements.avatarImg.src = '../assets/icon128.png';
  elements.userStatus.querySelector('.status-dot').classList.remove('online');
  
  // Disable create button
  elements.btnCreateLink.disabled = true;
}

// Setup event listeners
function setupEventListeners() {
  // Login
  elements.btnLogin.addEventListener('click', handleLogin);
  
  // Create link
  elements.btnCreateLink.addEventListener('click', handleCreateLink);
  
  // Copy
  elements.btnCopy.addEventListener('click', handleCopy);
  
  // Settings modal
  elements.btnSettings.addEventListener('click', () => {
    elements.settingsOverlay.classList.remove('hidden');
  });
  
  elements.btnCloseSettings.addEventListener('click', () => {
    elements.settingsOverlay.classList.add('hidden');
  });
  
  elements.settingsOverlay.addEventListener('click', (e) => {
    if (e.target === elements.settingsOverlay) {
      elements.settingsOverlay.classList.add('hidden');
    }
  });
  
  // Logout
  elements.btnLogout.addEventListener('click', handleLogout);
  
  // Settings toggles (sync both)
  const syncSettings = () => {
    const autoInject = elements.settingAutoInject.checked;
    const priceAlert = elements.settingPriceAlert.checked;
    
    if (elements.settingAutoInject2) elements.settingAutoInject2.checked = autoInject;
    if (elements.settingPriceAlert2) elements.settingPriceAlert2.checked = priceAlert;
    
    chrome.storage.local.set({ autoInject, priceAlert });
    
    if (currentTab?.id) {
      chrome.tabs.sendMessage(currentTab.id, {
        type: 'SETTINGS_CHANGED',
        autoInject,
      }).catch(() => {});
    }
  };
  
  const syncSettings2 = () => {
    if (elements.settingAutoInject) elements.settingAutoInject.checked = elements.settingAutoInject2.checked;
    if (elements.settingPriceAlert) elements.settingPriceAlert.checked = elements.settingPriceAlert2.checked;
    syncSettings();
  };
  
  elements.settingAutoInject?.addEventListener('change', syncSettings);
  elements.settingPriceAlert?.addEventListener('change', syncSettings);
  elements.settingAutoInject2?.addEventListener('change', syncSettings2);
  elements.settingPriceAlert2?.addEventListener('change', syncSettings2);
  
  // Wrapped events
  elements.btnShopeeWrapped?.addEventListener('click', handleShopeeWrapped);
  elements.btnCloseWrapped?.addEventListener('click', hideWrappedModal);
  elements.btnWrappedRetry?.addEventListener('click', handleShopeeWrapped);
  
  elements.wrappedOverlay?.addEventListener('click', (e) => {
    if (e.target === elements.wrappedOverlay) {
      hideWrappedModal();
    }
  });
}

// Handle login
async function handleLogin() {
  const token = prompt(
    'Nhập API Token của bạn:\n\n' +
    '1. Vào vunven.vn/profile\n' +
    '2. Kéo hạt gạoống mục "API Token"\n' +
    '3. Tạo token và copy vào đây'
  );
  
  if (!token?.trim()) return;
  
  setButtonLoading(elements.btnLogin, true);
  
  try {
    const response = await fetch(`${API_BASE}/api/v1/extension/me`, {
      headers: { 'X-API-Token': token.trim() },
    });
    
    const result = await response.json();
    
    if (result.success && result.data) {
      apiToken = token.trim();
      currentUser = result.data;
      
      await chrome.storage.local.set({ 
        apiToken,
        user: currentUser,
      });
      
      showLoggedInState();
      detectCurrentPage();
      showToast(`Xin chào, ${currentUser.displayName || currentUser.email}!`, 'success');
    } else {
      throw new Error(result.message || 'Token không hợp lệ');
    }
  } catch (error) {
    console.error('Login error:', error);
    showToast(error.message || 'Không thể đăng nhập', 'error');
  } finally {
    setButtonLoading(elements.btnLogin, false);
  }
}

// Handle create link
async function handleCreateLink() {
  if (!apiToken || !currentPlatform || !currentTab) return;
  
  const btnSpan = elements.btnCreateLink.querySelector('span');
  const originalText = btnSpan.textContent;
  
  elements.btnCreateLink.classList.add('loading');
  elements.btnCreateLink.disabled = true;
  btnSpan.textContent = 'Đang tạo...';
  
  try {
    const response = await fetch(`${API_BASE}/api/v1/extension/create-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Token': apiToken,
      },
      body: JSON.stringify({
        productUrl: currentTab.url,
        platform: currentPlatform.key,
      }),
    });
    
    const result = await response.json();
    
    if (result.success && result.data) {
      const affiliateUrl = result.data.shortLink || result.data.affiliateUrl;
      elements.affiliateLink.value = affiliateUrl;
      elements.linkResult.classList.remove('hidden');
      
      await copyToClipboard(affiliateUrl);
      showToast('Link đã tạo và copy!', 'success');
    } else {
      throw new Error(result.message || 'Không thể tạo link');
    }
  } catch (error) {
    console.error('Create link error:', error);
    showToast(error.message, 'error');
  } finally {
    elements.btnCreateLink.classList.remove('loading');
    elements.btnCreateLink.disabled = false;
    btnSpan.textContent = originalText;
  }
}

// Handle copy
async function handleCopy() {
  const link = elements.affiliateLink.value;
  if (!link) return;
  
  await copyToClipboard(link);
  showToast('Đã sao chép!', 'success');
}

// Handle logout
async function handleLogout() {
  await chrome.storage.local.remove(['apiToken', 'user']);
  apiToken = null;
  currentUser = null;
  
  elements.settingsOverlay.classList.add('hidden');
  elements.linkResult.classList.add('hidden');
  
  showLoggedOutState();
  showToast('Đã đăng hạt gạoất');
}

// ===================== SHOPEE WRAPPED =====================

// ========== WRAPPED PROGRESS SYSTEM ==========

// Update circular progress
function updateProgress(percent) {
  const fill = elements.progressRingFill;
  const percentText = elements.progressPercent;
  
  if (fill) {
    const circumference = 2 * Math.PI * 54; // r=54
    const offset = circumference - (percent / 100) * circumference;
    fill.style.strokeDashoffset = offset;
  }
  
  if (percentText) {
    percentText.textContent = `${Math.round(percent)}%`;
  }
}

// Update step status
function updateStep(stepNum, status) {
  const step = document.getElementById(`step-${stepNum}`);
  if (!step) return;
  
  // Reset classes
  step.classList.remove('active', 'done', 'error');
  
  const icon = step.querySelector('.step-icon');
  
  switch (status) {
    case 'active':
      step.classList.add('active');
      if (icon) icon.textContent = '⏳';
      break;
    case 'done':
      step.classList.add('done');
      if (icon) icon.textContent = '✅';
      break;
    case 'error':
      step.classList.add('error');
      if (icon) icon.textContent = '❌';
      break;
    default:
      if (icon) icon.textContent = '⏳';
  }
}

// Update progress status text
function updateProgressStatus(text) {
  if (elements.progressStatus) {
    elements.progressStatus.textContent = text;
  }
}

// Reset all steps
function resetAllSteps() {
  for (let i = 1; i <= 4; i++) {
    updateStep(i, 'waiting');
  }
  updateProgress(0);
  updateProgressStatus('Đang khởi tạo...');
  // Ẩn button retry
  elements.btnWrappedRetry?.classList.add('hidden');
}

// Show Wrapped Modal
function showWrappedModal() {
  elements.wrappedOverlay?.classList.remove('hidden');
  elements.wrappedProgress?.classList.remove('hidden');
  elements.wrappedError?.classList.add('hidden');
  resetAllSteps();
}

// Hide Wrapped Modal
function hideWrappedModal() {
  elements.wrappedOverlay?.classList.add('hidden');
}

// Show Wrapped Error - hiện button retry
function showWrappedError(message) {
  // Hiện button retry
  elements.btnWrappedRetry?.classList.remove('hidden');
  
  // Cập nhật status text
  updateProgressStatus('❌ ' + (message || 'Có lỗi xảy ra'));
  
  console.error('[Wrapped Error]', message);
}


// Generate Wrapped Card
async function generateWrappedCard(stats) {
  const userName = currentUser?.displayName || currentUser?.fullName || 'Bạn';
  const avatarUrl = currentUser?.avatarUrl || currentUser?.avatar || '';
  
  // Format số tiền theo VND
  const formatVND = (num) => {
    return new Intl.NumberFormat('vi-VN').format(num);
  };
  
  // Tính potential cashback (20% với max 40k/đơn)
  const potentialCashback = Math.min(stats.totalSpent * 0.2, stats.orderCount * 40000);
  
  // POST data để tạo short code (bảo mật hơn)
  const response = await fetch(`${API_BASE}/api/v1/wrapped/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      totalSpent: formatVND(stats.totalSpent),
      totalOrders: stats.orderCount,
      totalProducts: stats.itemCount,
      totalDiscountSaved: formatVND(stats.totalSaved || 0),
      totalSaved: formatVND(stats.totalSaved || 0),
      potentialHoàn hạt gạo: formatVND(Math.round(potentialCashback)),
      theme: 'sunrise',
      platform: 'Shopee',
      username: userName,
      avatarUrl: avatarUrl,
    }),
  });
  
  const result = await response.json();
  
  if (result.success && result.url) {
    return result.url;
  }
  
  throw new Error(result.message || 'Không thể tạo Wrapped card');
}

// Handle Shopee Wrapped button click
async function handleShopeeWrapped() {
  if (!apiToken) {
    showToast('Vui lòng đăng nhập trước', 'error');
    return;
  }
  
  showWrappedModal();
  
  try {
    // ===== STEP 1: Find/Open Shopee tab (0% -> 25%) =====
    updateStep(1, 'active');
    updateProgress(5);
    updateProgressStatus('Đang tìm tab Shopee...');
    
    const tabs = await chrome.tabs.query({ url: '*://shopee.vn/*' });
    
    let shopeeTabId;
    if (tabs.length === 0) {
      updateProgressStatus('Đang mở Shopee...');
      updateProgress(10);
      
      const newTab = await chrome.tabs.create({ 
        url: 'https://shopee.vn/user/purchase',
        active: true 
      });
      shopeeTabId = newTab.id;
      
      // Wait for page to fully load with progress animation
      for (let i = 0; i < 5; i++) {
        updateProgressStatus(`Chờ Shopee load... (${5-i}s)`);
        updateProgress(10 + (i * 3));
        await new Promise(r => setTimeout(r, 1000));
      }
    } else {
      shopeeTabId = tabs[0].id;
      updateProgress(20);
    }
    
    updateStep(1, 'done');
    updateProgress(25);
    
    // ===== STEP 2: Collect orders (25% -> 70%) =====
    updateStep(2, 'active');
    updateProgressStatus('Đang thu thập đơn hàng...');
    updateProgress(30);
    
    let scriptResults;
    try {
      scriptResults = await chrome.scripting.executeScript({
        target: { tabId: shopeeTabId },
        world: 'MAIN',
        func: () => {
          // Inline function để tránh vấn đề với Promise
          return new Promise((resolve) => {
            let tongDonHang = 0;
            let tongTienHang = 0;
            let tongTienHangChuaGiam = 0;
            let tongSanPhamDaMua = 0;
            let offset = 0;
            const limit = 20;
            const shops = {};
            const monthlySpend = {};
            
            function fetchPage() {
              const xhttp = new XMLHttpRequest();
              xhttp.onreadystatechange = function() {
                if (this.readyState == 4) {
                  if (this.status == 200) {
                    try {
                      const result = JSON.parse(this.responseText);
                      const orders = result.data?.details_list || [];
                      
                      if (orders.length === 0 && tongDonHang === 0) {
                        resolve({ error: 'Không có đơn hàng. Bạn đã đăng nhập Shopee chưa?' });
                        return;
                      }
                      
                      tongDonHang += orders.length;
                      
                      orders.forEach(order => {
                        const infoCard = order.info_card;
                        const finalTotal = (infoCard?.final_total || 0) / 100000;
                        tongTienHang += finalTotal;
                        
                        const createTime = infoCard?.create_time || order.ctime;
                        if (createTime) {
                          const date = new Date(createTime * 1000);
                          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                          monthlySpend[monthKey] = (monthlySpend[monthKey] || 0) + finalTotal;
                        }
                        
                        const shopName = infoCard?.shop_name || order.shop_name || 'Unknown';
                        shops[shopName] = (shops[shopName] || 0) + 1;
                        
                        const orderListCards = infoCard?.order_list_cards || [];
                        orderListCards.forEach(card => {
                          const productInfo = card.product_info;
                          const itemGroups = productInfo?.item_groups || [];
                          itemGroups.forEach(group => {
                            const items = group.items || [];
                            items.forEach(item => {
                              const orderPrice = (item.order_price || 0) / 100000;
                              tongSanPhamDaMua += item.amount || 1;
                              tongTienHangChuaGiam += orderPrice * (item.amount || 1);
                            });
                          });
                        });
                      });
                      
                      if (orders.length >= limit && offset < 1000) {
                        offset += limit;
                        fetchPage();
                      } else {
                        const tongTietKiem = tongTienHangChuaGiam - tongTienHang;
                        const topShop = Object.entries(shops).sort((a, b) => b[1] - a[1])[0];
                        const highestMonth = Object.entries(monthlySpend).sort((a, b) => b[1] - a[1])[0];
                        
                        resolve({
                          totalSpent: Math.round(tongTienHang),
                          orderCount: tongDonHang,
                          itemCount: tongSanPhamDaMua,
                          totalSaved: Math.round(tongTietKiem),
                          topShop: topShop ? topShop[0] : 'N/A',
                          topShopOrders: topShop ? topShop[1] : 0,
                          highestSpendMonth: highestMonth ? highestMonth[0] : 'N/A',
                          highestSpendAmount: highestMonth ? Math.round(highestMonth[1]) : 0,
                          avgOrderValue: tongDonHang > 0 ? Math.round(tongTienHang / tongDonHang) : 0,
                        });
                      }
                    } catch (e) {
                      resolve({ error: 'Parse error: ' + e.message });
                    }
                  } else {
                    resolve({ error: 'HTTP ' + this.status + ': Bạn cần đăng nhập Shopee' });
                  }
                }
              };
              xhttp.open("GET", "https://shopee.vn/api/v4/order/get_order_list?list_type=3&offset=" + offset + "&limit=" + limit, true);
              xhttp.send();
            }
            
            fetchPage();
          });
        },
      });
    } catch (scriptError) {
      updateStep(2, 'error');
      throw new Error(`Không thể chạy script: ${scriptError.message}`);
    }
    
    updateProgress(60);
    
    if (!scriptResults || !scriptResults[0]) {
      updateStep(2, 'error');
      throw new Error('Script không trả về kết quả');
    }
    
    const stats = scriptResults[0].result;
    
    if (!stats) {
      updateStep(2, 'error');
      throw new Error('Kết quả rỗng');
    }
    
    if (stats.error) {
      updateStep(2, 'error');
      throw new Error(stats.error);
    }
    
    updateStep(2, 'done');
    updateProgress(70);
    updateProgressStatus(`Đã thu thập ${stats.orderCount} đơn hàng!`);
    
    // Small delay to show the order count
    await new Promise(r => setTimeout(r, 500));
    
    // ===== STEP 3: Generate card (70% -> 90%) =====
    updateStep(3, 'active');
    updateProgressStatus('Đang tạo Wrapped card...');
    updateProgress(75);
    
    const cardUrl = await generateWrappedCard(stats);
    
    updateStep(3, 'done');
    updateProgress(90);
    
    // ===== STEP 4: Open result (90% -> 100%) =====
    updateStep(4, 'active');
    updateProgressStatus('Đang mở kết quả...');
    updateProgress(95);
    
    // Small delay for visual feedback
    await new Promise(r => setTimeout(r, 300));
    
    updateStep(4, 'done');
    updateProgress(100);
    updateProgressStatus('🎉 Hoàn thành!');
    
    // Auto open in new tab after 500ms
    await new Promise(r => setTimeout(r, 500));
    chrome.tabs.create({ url: cardUrl, active: true });
    
    // Close modal after opening tab
    setTimeout(() => {
      hideWrappedModal();
    }, 1000);
    
  } catch (error) {
    console.error('Wrapped error:', error);
    console.error('Error stack:', error.stack);
    showWrappedError(error.message || 'Đã xảy ra lỗi không xác định');
  }
}

// Utilities
function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

function formatNumber(num) {
  return new Intl.NumberFormat('vi-VN').format(num);
}

function setButtonLoading(btn, loading) {
  btn.disabled = loading;
  btn.classList.toggle('loading', loading);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
  }
}

function showToast(message, type = '') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  requestAnimationFrame(() => toast.classList.add('show'));
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 200);
  }, 2500);
}

// Listen for messages
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TOKEN_UPDATED') {
    apiToken = message.apiToken;
    currentUser = message.user;
    showLoggedInState();
    detectCurrentPage();
  }
  
  if (message.type === 'TOKEN_CLEARED') {
    apiToken = null;
    currentUser = null;
    showLoggedOutState();
  }
});
