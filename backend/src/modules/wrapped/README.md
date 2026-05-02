# Wrapped Module

Module tạo "Year in Review" cards - giống Spotify Wrapped nhưng cho shopping stats.

## 🎯 Features

- Generate wrapped card với nhiều themes
- Hiển thị thống kê mua sắm (Shopee, TikTok, Lazada...)
- Export card dưới dạng HTML (có thể screenshot hoặc convert sang PNG)

## 📡 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/v1/wrapped/shopee-stats` | Lấy thống kê Shopee |
| POST | `/api/v1/wrapped/generate` | Generate wrapped card |
| GET | `/api/v1/wrapped/card/:theme` | Get card HTML by theme |
| GET | `/api/v1/wrapped/demo` | Demo page với form test |

## 🎨 Available Themes

| Theme | Mô tả |
|-------|-------|
| `sunrise` | Vàng neon (mặc định) |
| `black` | Đen classic |
| `black_new` | Đen mới 2025 |
| `white_new` | Trắng minimal |
| `purple` | Tím gradient |
| `pink` | Hồng |
| `vunven` | VunVen orange brand |

## 📝 Usage Example

### Get card HTML
```
GET /api/v1/wrapped/card/sunrise?totalSpent=15.500.000&totalOrders=156&totalProducts=423&totalDiscountSaved=2.350.000&totalSaved=3.150.000&potentialCashback=1.550.000&platform=Shopee
```

### Generate card via POST
```json
POST /api/v1/wrapped/generate
{
  "totalSpent": "15.500.000",
  "totalOrders": 156,
  "totalProducts": 423,
  "totalDiscountSaved": "2.350.000",
  "totalSaved": "3.150.000",
  "potentialCashback": "1.550.000",
  "theme": "sunrise",
  "platform": "Shopee"
}
```

## 🖼️ Card Content

Card sẽ hiển thị:
- Logo platform (Shopee/TikTok/Lazada...)
- Thông điệp vui: "XÓA APP SHOPEE THÔI! BẠN NGHIỆN SHOPEE NẶNG QUÁ RỒI 😝"
- Số tiền đã chi tiêu
- Tổng đơn hàng đã giao
- Số sản phẩm đã mua
- Tiền tiết kiệm từ mã giảm giá
- **Tổng tiết kiệm**
- **Tiền hạt gạo thưởng tiềm năng qua VunVen**
- CTA: "Mua sắm nhận hạt gạo đến 50% tại: vunven.vn"

## 🔧 TODO

- [ ] Integrate Puppeteer để export PNG
- [ ] Upload card image lên R2 CDN
- [ ] Lấy real data từ Shopee API (nếu có)
- [ ] Thêm share buttons (Facebook, Zalo...)
