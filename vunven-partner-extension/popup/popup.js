// Vun Vén Partner Extension — Popup Script

document.addEventListener('DOMContentLoaded', () => {
  // Display extension version from manifest
  const manifest = chrome.runtime.getManifest();
  const versionEl = document.getElementById('ext-version');
  if (versionEl && manifest.version) {
    versionEl.textContent = 'v' + manifest.version;
  }

  // Open Shopee Affiliate in new tab
  const btnOpen = document.getElementById('btn-open-shopee');
  if (btnOpen) {
    btnOpen.addEventListener('click', () => {
      chrome.tabs.create({ url: 'https://affiliate.shopee.vn' });
      window.close();
    });
  }
});
