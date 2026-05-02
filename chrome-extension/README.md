# VunVen Chrome Extension

Chrome Extension hỗ trợ tạo affiliate link tự động khi browse các trang TMĐT.

## Tính năng

- [x] Tự động nhận diện trang Shopee, TikTok Shop, Lazada
- [x] Một click tạo affiliate link
- [x] Hiển thị biểu đồ giá 30 ngày (injected vào trang Shopee)
- [x] Popup đăng nhập với tài khoản Vun Vén
- [ ] Thông báo khi giá giảm
- [ ] Lịch sử link đã tạo

## Cấu trúc

```
chrome-extension/
├── manifest.json          # Extension manifest v3
├── popup/
│   ├── popup.html        # UI khi click icon
│   ├── popup.css
│   └── popup.js
├── background/
│   └── service-worker.js # Background service worker
├── content/
│   ├── content.js        # Inject biểu đồ giá vào trang web
│   └── content.css
├── assets/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## Cài đặt Icon

Cần thêm các file icon vào thư mục `assets/`:

```bash
# Tạo thư mục assets
mkdir -p assets

# Cần 3 kích thước icon:
# - icon16.png  (16x16 pixels) - Toolbar icon
# - icon48.png  (48x48 pixels) - Extensions page
# - icon128.png (128x128 pixels) - Chrome Web Store
```

Hoặc dùng online tool để tạo icon:
1. Tạo logo 128x128 PNG
2. Dùng tool resize (https://squoosh.app/) để tạo các kích thước nhỏ hơn

## Platforms hỗ trợ

| Platform | Create Link API | Status |
|----------|-----------------|--------|
| Shopee | Backend proxy | ✅ |
| TikTok Shop | `/v2/tiktokshop_product_feeds/create_link` | ✅ |
| Lazada | `/v1/product_link/create` | ✅ |

## Development

### Load Extension

```bash
# Load extension trong Chrome
1. Mở chrome://extensions/
2. Bật "Developer mode"
3. Click "Load unpacked"
4. Chọn thư mục chrome-extension/
```

### Test biểu đồ giá

1. Mở trang sản phẩm Shopee (https://shopee.vn/xxx-ixxxxxx.xxxxxx)
2. Widget VunVen sẽ tự động hạt gạoất hiện dưới giá sản phẩm
3. Xem thống kê giá và biểu đồ 30 ngày

### Debug

```bash
# Background service worker logs
1. Mở chrome://extensions/
2. Click "service worker" link
3. Xem console logs

# Content script logs
1. Mở trang Shopee
2. F12 → Console
3. Filter theo "VunVen"
```

## API Integration

Extension gọi backend tại `https://api.vunven.vn`:

- `POST /api/v1/shopee/generate-link` - Tạo link Shopee
- `POST /api/v1/tiktokshop/generate-link` - Tạo link TikTok Shop  
- `POST /api/v1/lazada/generate-link` - Tạo link Lazada
- `GET /api/v1/users/me` - Lấy thông tin user

## TODO

- [x] Setup manifest.json
- [x] Tạo popup UI
- [x] Implement content script detect URL
- [x] Inject biểu đồ giá vào trang Shopee
- [x] Connect với backend API (`https://api.vunven.vn`)
- [ ] Lấy dữ liệu giá thật từ API
- [ ] Thêm tính năng thông báo giá
- [ ] Test trên TikTok Shop và Lazada
- [ ] Publish lên Chrome Web Store
