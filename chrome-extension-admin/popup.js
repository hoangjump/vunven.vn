document.addEventListener('DOMContentLoaded', () => {
  const statusEl = document.getElementById('status');

  chrome.runtime.sendMessage({ action: 'checkAuth' }, (response) => {
    if (response?.success) {
      statusEl.className = 'status ok';
      statusEl.textContent = `✓ Đã đăng nhập: ${response.user?.fullName || response.user?.email || 'Admin'}`;
    } else {
      statusEl.className = 'status warn';
      statusEl.textContent = '⚠ Chưa đăng nhập. Mở affiliate.shopee.vn để bắt đầu.';
    }
  });
});
