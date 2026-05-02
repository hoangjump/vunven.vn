# ĐẶC TẢ API CHO iOS APP — VunVen

Base URL: `https://api.vunven.vn/api/v1`
Auth: `Authorization: Bearer {accessToken}`
Platform header: `X-Platform: ios` (skip Turnstile captcha)

---

## CÂU TRẢ LỜI CHUNG

### Response wrapper
Tất cả endpoint đều wrap trong:
```json
{ "success": true, "data": <T>, "message": "..." }
```
Khi lỗi:
```json
{ "success": false, "message": "Mô tả lỗi", "error": "Error type" }
```

### Pagination
```json
{ "data": [...], "meta": { "total": 100, "page": 1, "limit": 20, "totalPages": 5, "hasNext": true, "hasPrev": false } }
```

### Date format
ISO 8601 string: `"2026-03-23T11:04:28.000Z"`

### Number types
- `balance`: number (decimal, ví dụ `150000.00`)
- `coinBalance`: number (integer, ví dụ `109033215`)

> Public UI label: hiển thị là “hạt gạo”. `coinBalance`, `missionXu`, `pendingXu`, `bonusXu`, `rewardXu` là tên field legacy trong API, không đổi nếu backend chưa migrate.
- `orderAmount`, `cashbackAmount`: number (decimal)

---

## 1. AUTH

### POST /auth/login
Auth: Không
```json
// Request
{ "email": "user@gmail.com", "password": "123456" }

// Response
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 604800,
    "user": {
      "userId": 8,
      "email": "user@gmail.com",
      "fullName": "Hoàng Văn (Jump)",
      "avatar": "https://cdn.vunven.vn/avatar/2026/02/8_xxx.webp",
      "balance": 0.00,
      "coinBalance": 109033215,
      "isVerified": true,
      "referralCode": "SYSTEM001",
      "rankCode": "elite",
      "totalOrders": 48,
      "totalCashbackEarned": 0.00,
      "phone": null,
      "createdAt": "2026-02-04T16:55:06.723Z"
    }
  },
  "message": "Login successful"
}
```
Ghi chú: iOS gửi header `X-Platform: ios` → skip Turnstile captcha

### POST /auth/register
Auth: Không
```json
// Request
{ "email": "new@gmail.com", "password": "123456", "fullName": "Nguyen Van A", "referralCode": "ABC123" }
// referralCode optional

// Response: same shape as login
```

### POST /auth/google
Auth: Không
```json
// Request
{ "idToken": "eyJhbGciOiJSUz...", "referralCode": "ABC123" }
// referralCode optional

// Response: same shape as login
```

### POST /auth/apple
Auth: Không
```json
// Request
{ "identityToken": "eyJraWQiOiJ...", "fullName": "Nguyen Van A", "email": "user@icloud.com" }
// fullName + email only sent on first sign-in (Apple rule)

// Response: same shape as login
```

### POST /auth/refresh
Auth: Không
```json
// Request
{ "refreshToken": "eyJhbGciOiJIUzI1NiIs..." }

// Response: same shape as login (new tokens + user)
```

### POST /auth/logout
Auth: Có
```json
// Request: empty body
// Response
{ "success": true, "message": "Logged out successfully" }
```

---

## 2. USER PROFILE

### GET /users/me
Auth: Có
```json
{
  "success": true,
  "data": {
    "userId": 8,
    "email": "user@gmail.com",
    "fullName": "Hoàng Văn (Jump)",
    "avatar": "https://cdn.vunven.vn/avatar/2026/02/8_xxx.webp",
    "balance": 0.00,
    "coinBalance": 109033215,
    "isVerified": true,
    "referralCode": "VUNVEN123",
    "rankCode": "elite",
    "totalOrders": 48,
    "totalCashbackEarned": 0.00,
    "phone": null,
    "createdAt": "2026-02-04T16:55:06.723Z"
  }
}
```
Ghi chú: Không trả `passwordHash`, `bankAccountNumber`, `bankName` (stripped for security)

### GET /users/balance
Auth: Có
```json
{
  "success": true,
  "data": {
    "coinBalance": 109033215,
    "pendingCoins": 0,
    "totalEarned": 109033215,
    "vndEquivalent": 1090332150,
    "config": {
      "cashbackRate": 10,
      "withdrawRate": 10,
      "voucherRate": 10,
      "minWithdrawCoins": 1000
    }
  }
}
```

### GET /users/rank
Auth: Có
```json
{
  "success": true,
  "data": {
    "currentRank": {
      "code": "elite",
      "name": "Elite",
      "nameVi": "Ưu tú",
      "minOrders": 20,
      "cashbackMinPercent": 7,
      "cashbackMaxPercent": 12,
      "badgeColor": "#10B981",
      "badgeIcon": "star",
      "avgCashback": 9.5,
      "cashbackBonus": 0.5
    },
    "nextRank": {
      "code": "champion",
      "name": "Champion",
      "nameVi": "Nhà vô địch",
      "minOrders": 50,
      "cashbackMinPercent": 10,
      "cashbackMaxPercent": 15,
      "badgeColor": "#8B5CF6",
      "badgeIcon": "crown",
      "avgCashback": 12.5,
      "cashbackBonus": 1.0
    },
    "totalOrders": 48,
    "ordersToNextRank": 2,
    "progress": 96
  }
}
```

### GET /users/leaderboard?limit=10
Auth: Không (public)
```json
{
  "success": true,
  "data": [
    {
      "userId": 8,
      "fullName": "Hoàng Văn (Jump)",
      "avatar": "https://cdn.vunven.vn/avatar/2026/02/8_xxx.webp",
      "rankCode": "elite",
      "totalOrders": 48,
      "totalCashbackEarned": 0.00
    },
    {
      "userId": 35,
      "fullName": "Trương Thị Hoài Dung",
      "avatar": null,
      "rankCode": "trainee",
      "totalOrders": 1,
      "totalCashbackEarned": 0.00
    }
  ]
}
```
Ghi chú: Hiện sort by `totalCashbackEarned` DESC. Nếu muốn sort by `coinBalance` thì cần sửa backend. UI vẫn hiển thị số này là hạt gạo.

---

## 3. CASHBACK & TRANSACTIONS

### GET /cashback/transactions?page=1&limit=20&status=pending
Auth: Có
Query: `page` (default 1), `limit` (default 20), `status` (optional: pending|confirmed|approved|rejected|paid)
```json
{
  "success": true,
  "data": [
    {
      "transactionId": 223,
      "userId": 31,
      "merchantId": 1,
      "merchant": {
        "merchantId": 1,
        "merchantName": "Shopee",
        "logoUrl": "https://img.logo.dev/shopee.vn?token=...&size=128",
        "commissionRate": 5.00
      },
      "orderId": "260323V0WMGFQY_13121274362_120956775847",
      "itemName": "Máy xay sinh tố mini cầm tay meet juice 500ml",
      "orderAmount": 187320.00,
      "cashbackAmount": 2157.45,
      "cashbackRate": 19.26,
      "status": "approved",
      "purchaseDate": "2026-03-23T11:04:28.000Z",
      "confirmedDate": null,
      "approvedDate": "2026-03-24T08:47:46.000Z",
      "rejectedDate": null,
      "estimatedApproveDate": null,
      "rejectionReason": null,
      "createdAt": "2026-03-24T08:47:46.246Z"
    }
  ]
}
```
Ghi chú: Response là **array trực tiếp** trong `data`, không có pagination meta hiện tại.

### GET /cashback/summary
Auth: Có
```json
{
  "success": true,
  "data": {
    "pending": 50000,
    "confirmed": 30000,
    "approved": 120000,
    "total": 200000,
    "balance": 150000
  }
}
```

---

## 4. MERCHANTS

### GET /merchants?page=1&limit=20&search=shopee
Auth: Không (public)
```json
{
  "success": true,
  "data": [
    {
      "merchantId": 1,
      "merchantName": "Shopee",
      "logoUrl": "https://img.logo.dev/shopee.vn?token=...&size=128",
      "description": "Sàn thương mại điện tử hàng đầu Đông Nam Á",
      "websiteUrl": "https://shopee.vn",
      "commissionRate": 5.00,
      "isActive": true,
      "isFeatured": true,
      "clickCount": 0,
      "categoryId": 1,
      "category": {
        "categoryId": 1,
        "categoryName": "Thương mại điện tử",
        "slug": "thuong-mai-dien-tu"
      }
    }
  ]
}
```

### GET /merchants/featured?limit=10
Auth: Không (public)
Response: same shape, filtered by `isFeatured = true`

### GET /merchants/:id
Auth: Không (public)
Response: single merchant object (same fields)

---

## 5. DAILY CHECKIN

### GET /daily-checkin/status
Auth: Có
```json
{
  "success": true,
  "data": {
    "today": "2026-03-31",
    "checkedInToday": false,
    "currentStreak": 1,
    "clickStatus": null,
    "clickLink": null,
    "completedToday": 0,
    "maxMissions": 8,
    "missionXu": 5,
    "pendingXu": 0,
    "weekDays": [
      { "date": "2026-03-25", "dayLabel": "T2", "checked": false, "isToday": false, "hạt gạo": 0, "bonusXu": 0 },
      { "date": "2026-03-26", "dayLabel": "T3", "checked": true, "isToday": false, "hạt gạo": 10, "bonusXu": 0 },
      { "date": "2026-03-27", "dayLabel": "T4", "checked": false, "isToday": false, "hạt gạo": 0, "bonusXu": 0 },
      { "date": "2026-03-28", "dayLabel": "T5", "checked": false, "isToday": false, "hạt gạo": 0, "bonusXu": 0 },
      { "date": "2026-03-29", "dayLabel": "T6", "checked": false, "isToday": false, "hạt gạo": 0, "bonusXu": 0 },
      { "date": "2026-03-30", "dayLabel": "T7", "checked": false, "isToday": false, "hạt gạo": 0, "bonusXu": 0 },
      { "date": "2026-03-31", "dayLabel": "CN", "checked": false, "isToday": true, "hạt gạo": 0, "bonusXu": 0 }
    ],
    "nextMilestone": { "day": 7, "hạt gạo": 50 }
  }
}
```

### POST /daily-checkin/generate-link
Auth: Có
```json
// Request: empty body

// Response
{
  "success": true,
  "data": {
    "url": "https://shorten.asia/xxxxx",
    "affiliateUrl": "https://go.isclix.com/deep_link/...",
    "message": "Truy cập link để hoàn thành nhiệm vụ"
  }
}
```

### POST /daily-checkin/verify
Auth: Có
```json
// Request: empty body

// Response
{
  "success": true,
  "data": {
    "confirmed": true,
    "pendingXu": 5,
    "streakCount": 2
  }
}
```

---

## 6. MISSIONS

### GET /missions?limit=5&status=active
Auth: Có
```json
{
  "success": true,
  "data": [
    {
      "missionId": 5,
      "title": "Tham gia nhóm của vunven.vn trên facebook",
      "description": "Tham gia nhóm của vunven.vn trên facebook",
      "instructions": "Bước 1: Truy cập https://www.facebook.com/groups/vunven.vn\n...",
      "rewardXu": 200,
      "rewardDescription": null,
      "category": "social",
      "maxPerUser": 1,
      "maxTotal": null,
      "completedCount": 0,
      "requiresProof": true,
      "proofType": "screenshot",
      "startsAt": "2026-03-25T09:55:00.000Z",
      "expiresAt": "2026-12-31T16:55:00.000Z",
      "isActive": true,
      "userStatus": "available",
      "userSubmissions": 0
    }
  ]
}
```
Ghi chú: `userStatus` = available | pending | completed | full. `userSubmissions` = số lần user đã submit.

### POST /missions/submit
Auth: Có
```json
// Request
{
  "missionId": 5,
  "proofUrl": "https://i.ibb.co/xxx.jpg",
  "note": "Đã bình luận trên bài viết"
}

// Response
{ "success": true, "message": "Đã gửi bài nộp, chờ admin duyệt" }
```

---

## 7. LINK GENERATOR

### POST /tracking/generate
Auth: Có
```json
// Request
{ "url": "https://shopee.vn/product/123", "platform": "shopee" }
// platform optional — auto-detected from URL

// Response
{
  "success": true,
  "data": {
    "url": "https://go.isclix.com/deep_link/...",
    "affiliateUrl": "https://go.isclix.com/deep_link/...",
    "shortUrl": "https://vunven.vn/s/abc123"
  }
}
```
Ghi chú: `shortUrl` là field chắc chắn có nếu thành công. `affiliateUrl` là full link. iOS nên dùng `shortUrl` hoặc `affiliateUrl` hoặc `url` (fallback chain).

---

## 8. WITHDRAWAL

### POST /withdrawal/request-otp
Auth: Có
```json
// Request: empty body
// Response
{ "success": true, "message": "OTP đã được gửi qua Telegram" }
```

### POST /withdrawal/request
Auth: Có
```json
// Request
{
  "amount": 100000,
  "method": "bank_transfer",
  "otp": "123456",
  "accountDetails": {
    "bankName": "Techcombank",
    "bankAccount": "0376215739",
    "accountHolder": "VU VAN HOANG"
  }
}

// Response
{ "success": true, "message": "Yêu cầu rút tiền thành công" }
```

### GET /withdrawal/history?page=1&limit=20
Auth: Có
```json
{
  "success": true,
  "data": [
    {
      "withdrawalId": 15,
      "userId": 8,
      "amount": 100000.00,
      "method": "bank_transfer",
      "accountDetails": {
        "bankName": "Techcombank",
        "bankAccount": "0376215739",
        "accountHolder": "VU VAN HOANG"
      },
      "status": "completed",
      "requestedAt": "2026-03-08T07:08:44.839Z",
      "processedAt": "2026-03-08T07:09:00.307Z",
      "completedAt": null,
      "adminNote": null
    }
  ]
}
```

### GET /withdrawal/my-limits
Auth: Có
```json
{
  "success": true,
  "data": {
    "minAmount": 10000,
    "maxAmount": 5000000,
    "dailyLimit": 10000000,
    "remainingToday": 10000000
  }
}
```

---

## 9. REFERRAL

### GET /referral/stats
Auth: Có
```json
{
  "success": true,
  "data": {
    "totalReferrals": 5,
    "totalEarnings": 250000,
    "pendingEarnings": 50000,
    "referralCode": "VUNVEN123"
  }
}
```

### GET /referral/my-tier
Auth: Có
```json
{
  "success": true,
  "data": {
    "currentTier": {
      "id": 1,
      "name": "Bronze",
      "minReferrals": 0,
      "commissionRate": 5.00,
      "bonusAmount": 50000
    },
    "nextTier": {
      "id": 2,
      "name": "Silver",
      "minReferrals": 10,
      "commissionRate": 7.00,
      "bonusAmount": 70000
    },
    "progress": 50,
    "totalReferrals": 5
  }
}
```

---

## 10. NOTIFICATIONS

### GET /notifications?page=1&limit=20
Auth: Có
```json
{
  "success": true,
  "data": [
    {
      "notificationId": 82,
      "userId": 34,
      "title": "🎉 Bạn có 1 đơn hàng mới!",
      "message": "🛒 *Cập nhật đơn hàng 11/3/2026*\n\n📦 Tổng: 1 đơn\n💰 hạt gạo dự kiến: *105* hạt gạo",
      "type": "cashback",
      "isRead": false,
      "linkUrl": "/dashboard/orders",
      "createdAt": "2026-03-11T06:15:07.464Z"
    }
  ]
}
```
Ghi chú: `type` = cashback | withdrawal | system | promotion

### GET /notifications/unread-count
Auth: Có
```json
{ "success": true, "data": { "count": 3 } }
```

### PUT /notifications/:id/read
Auth: Có
```json
{ "success": true, "message": "Marked as read" }
```

### PUT /notifications/read-all
Auth: Có
```json
{ "success": true, "message": "All marked as read" }
```

---

## 11. EVENTS (Banners)

### GET /events/active
Auth: Không (public)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Quay số may mắn",
      "slug": "quay-so",
      "shortDescription": "Quay số nhận hạt gạo miễn phí",
      "type": "lucky_wheel",
      "status": "active",
      "bannerUrl": "https://cdn.vunven.vn/events/banner.jpg",
      "thumbnailUrl": "https://cdn.vunven.vn/events/thumb.jpg",
      "startDate": "2026-03-01T00:00:00.000Z",
      "endDate": "2026-04-30T23:59:59.000Z",
      "isFeatured": true
    }
  ]
}
```
Ghi chú: Dùng `bannerUrl` cho banner slider trên Dashboard. Filter `isFeatured = true` để lấy banner chính.

---

## 12. PROFILE — THÔNG TIN CÁ NHÂN

### PUT /users/me
Auth: Có
```json
// Request (partial update — chỉ gửi field cần sửa)
{ "fullName": "Nguyễn Văn B", "phone": "0901234567" }

// Response
{
  "success": true,
  "data": { "userId": 8, "fullName": "Nguyễn Văn B", "phone": "0901234567", ... }
}
```

---

## 13. BANK ACCOUNTS (Tài khoản ngân hàng)

### GET /bank-accounts
Auth: Có
```json
{
  "success": true,
  "data": [
    {
      "bankAccountId": 2,
      "userId": 8,
      "bankCode": "VCB",
      "bankName": "Ngân hàng TMCP Ngoại Thương Việt Nam",
      "bankShortName": "Vietcombank",
      "bankLogo": "https://cdn.vietqr.io/img/VCB.png",
      "accountNumber": "0376215739",
      "accountHolderName": "VU VAN HOANG",
      "isDefault": true,
      "isVerified": false
    },
    {
      "bankAccountId": 3,
      "userId": 8,
      "bankCode": "TCB",
      "bankName": "Ngân hàng TMCP Kỹ thương Việt Nam",
      "bankShortName": "Techcombank",
      "bankLogo": "https://cdn.vietqr.io/img/TCB.png",
      "accountNumber": "0376215739",
      "accountHolderName": "VU VAN HOANG",
      "isDefault": false,
      "isVerified": false
    }
  ]
}
```

### POST /bank-accounts
Auth: Có
```json
// Request
{
  "bankCode": "VCB",
  "bankName": "Ngân hàng TMCP Ngoại Thương Việt Nam",
  "bankShortName": "Vietcombank",
  "accountNumber": "0376215739",
  "accountHolderName": "VU VAN HOANG"
}

// Response: created bank account object
```

### PUT /bank-accounts/:id
Auth: Có
```json
// Request (partial)
{ "accountNumber": "1234567890", "accountHolderName": "NGUYEN VAN A" }
```

### DELETE /bank-accounts/:id
Auth: Có
```json
{ "success": true, "message": "Bank account deleted" }
```

### POST /bank-accounts/:id/set-default
Auth: Có
```json
{ "success": true, "message": "Set as default" }
```
Ghi chú: Max 5 bank accounts per user. `bankLogo` dùng CDN VietQR `https://cdn.vietqr.io/img/{bankCode}.png`

---

## 14. USER DEVICES (Thiết bị)

### POST /user-devices
Auth: Có
```json
// Request (iOS push token registration)
{
  "deviceToken": "abc123...hex",
  "platform": "ios",
  "deviceType": "iPhone",
  "appVersion": "1.0.0"
}

// Response
{ "success": true, "message": "Device registered" }
```

---

## 15. API TOKEN (Shortcuts)

### GET /users/api-token
Auth: Có
```json
{
  "success": true,
  "data": {
    "hasToken": true,
    "token": null,
    "maskedToken": "abc12345••••••••••••••••yz789012"
  }
}
```
Ghi chú: GET không trả full token (bảo mật). Chỉ POST mới trả token mới.

### POST /users/api-token
Auth: Có
```json
{
  "success": true,
  "data": "tvt_abc123...full_token_here"
}
```

---

## 16. TRANG CÁ NHÂN — MAPPING SECTIONS → API

| Section trên web mobile | API endpoint | Ghi chú |
|------------------------|-------------|---------|
| Avatar + Tên + Email + Rank | `GET /users/me` | rankCode → badge |
| Số dư hạt gạo + VND | `GET /users/balance` | coinBalance + vndEquivalent |
| Nút Rút tiền | → navigate to Withdrawal flow | |
| Quick actions (Giới thiệu, Hạng, Shortcuts, Hỗ trợ) | Navigate links | |
| Mã giới thiệu | `GET /users/me` → referralCode | Copy + ShareLink |
| Thông tin cá nhân | `GET /users/me` | fullName, email, phone |
| Sửa thông tin | `PUT /users/me` | partial update |
| Tài khoản ngân hàng | `GET /bank-accounts` | List + CRUD |
| Kết nối Telegram | `GET /users/me` → telegramId | null = chưa kết nối |
| API Token | `GET /users/api-token` | |
| Xem hạng | `GET /users/rank` | currentRank + progress |
| Đăng xuất | `POST /auth/logout` | |

---

## 17. SOCIAL FEED

### GET /social-feed
Auth: Optional (có token → hiện `isLiked`)
Query: `limit` (default 20), `cursor` (last post ID)
```json
{
  "success": true,
  "data": [
    {
      "id": 5213,
      "userId": 1,
      "content": "2 thùng Greenfarm 110ml còn 227k/th\n\n- Ít đường: \nhttps://vunven.vn/s/YwJfFLW",
      "imageUrl": "https://t-f64-zpg-r.zdn.vn/480/5489290349591200360/fc130179823a03645a2b.jxl",
      "videoUrl": null,
      "postType": "image",
      "isPinned": false,
      "isPublished": true,
      "createdAt": "2026-04-01T13:06:35.585Z",
      "updatedAt": "2026-04-01T13:06:35.585Z",
      "user": {
        "userId": 1,
        "fullName": "Anh Quản Gia",
        "avatar": "https://cdn.vunven.vn/avatar/2026/02/1_xxx_bot.webp",
        "role": "bot"
      },
      "likesCount": 5,
      "commentsCount": 2,
      "isLiked": false,
      "poll": null
    }
  ]
}
```
Ghi chú:
- `postType`: `text` | `image` | `video` | `poll`
- `tags`: array of tag slugs (VD: `["hot", "bach-hoa"]`)
- Pinned posts hiện đầu tiên (page 1 only)
- Pagination: cursor-based — gửi `cursor=lastPostId` cho page tiếp
- **Filter by tag:** `GET /social-feed?tag=hot`
- **Ai đăng bài:** Chỉ employee/bot/admin — user thường KHÔNG đăng được

### GET /social-feed/tags
Auth: Không (public)
```json
{
  "success": true,
  "data": [
    { "slug": "hot", "name": "HOT", "color": "#EF4444" },
    { "slug": "khoe-dep", "name": "Khoẻ - Đẹp", "color": "#10B981" },
    { "slug": "bach-hoa", "name": "Bách hoá", "color": "#F59E0B" },
    { "slug": "dien-tu", "name": "Điện tử - Công nghệ", "color": "#3B82F6" },
    { "slug": "gia-dinh", "name": "Gia đình", "color": "#8B5CF6" },
    { "slug": "tips", "name": "Tips & Trick", "color": "#EC4899" },
    { "slug": "review", "name": "Review Thật", "color": "#14B8A6" }
  ]
}
```
iOS dùng cho: horizontal scroll pills + bottom sheet filter (giống screenshot đối thủ)

### GET /social-feed/:postId
Auth: Optional
Response: single post (same shape)

### POST /social-feed/:postId/like
Auth: Có
```json
// Response
{ "success": true, "data": { "liked": true, "likesCount": 6 } }
```

### GET /social-feed/:postId/comments?limit=20&cursor=xxx
Auth: Optional
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "postId": 5213,
      "userId": 8,
      "content": "Deal ngon quá!",
      "parentId": null,
      "createdAt": "2026-04-01T13:10:00.000Z",
      "user": {
        "userId": 8,
        "fullName": "Hoàng Văn (Jump)",
        "avatar": "https://cdn.vunven.vn/avatar/xxx.webp"
      }
    }
  ]
}
```
Ghi chú: `parentId` = null → comment gốc, có value → reply comment

### POST /social-feed/:postId/comments
Auth: Có
```json
// Request
{ "content": "Deal ngon!", "parentId": null }
// parentId = commentId nếu reply

// Response: single comment object
```

### POST /social-feed/:postId/poll/vote
Auth: Có
```json
// Request
{ "optionIndex": 0 }

// Response: updated poll object
```

### WebSocket — Social Feed realtime
```
URL: wss://api.vunven.vn/social-feed?token={accessToken}
Namespace: /social-feed
Auth: token trong query param

Server events (listen):
- 'newPost' → post mới đăng (append to top)
- 'postLiked' → { postId, likesCount }
- 'newComment' → { postId, comment }
```

---

## 18. CHAT ZONES

### Rooms hiện có (admin tạo sẵn, user không tự tạo)

| ID | Tên | Emoji |
|----|-----|-------|
| 1 | Tập Sự Săn Sale | 💬 |
| 2 | Chéo Game | 💬 |
| 3 | Trò Chuyện Linh Tinh | 💬 |

### GET /chat-zones/rooms
Auth: Có
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Tập Sự Săn Sale",
      "description": "Nơi các tập sự chia sẻ deal hot và săn sale",
      "icon": "🔥",
      "iconEmoji": "💬",
      "slug": "tập-sự-săn-sale",
      "isActive": true,
      "sortOrder": 0,
      "onlineCount": 3
    }
  ]
}
```

### GET /chat-zones/rooms/:roomId/messages?limit=50&cursor=xxx
Auth: Có
```json
{
  "success": true,
  "data": [
    {
      "id": 15,
      "roomId": 1,
      "userId": 41,
      "content": "chát",
      "imageUrl": null,
      "createdAt": "2026-03-12T08:35:10.631Z",
      "user": {
        "userId": 41,
        "fullName": "Hu Hung",
        "avatar": null,
        "role": "user"
      }
    }
  ]
}
```
Ghi chú:
- Messages trả theo thứ tự cũ→mới (chronological)
- Cursor-based: gửi `cursor=oldestMessageId` để load thêm messages cũ
- Max 100 messages/room (auto cleanup)

### WebSocket — Chat realtime

```
URL: wss://api.vunven.vn/chat?token={accessToken}
Namespace: /chat
Auth: token trong query param (handshake)
```

**CORS:** iOS cần được thêm vào whitelist — hiện chỉ có web domains.
Backend cần thêm iOS bundle URL hoặc dùng wildcard cho mobile.

**Client gửi (emit):**
```
joinRoom     → { roomId: 1 }
leaveRoom    → { roomId: 1 }
sendMessage  → { roomId: 1, content: "Hello", imageUrl?: "https://..." }
getOnlineUsers → { roomId: 1 }
startTyping  → { roomId: 1 }
stopTyping   → { roomId: 1 }
```

**Server gửi (listen):**
```
roomList     → [rooms] (on connect)
roomJoined   → { roomId, messages: [...], onlineUsers, onlineCount }
newMessage   → { id, roomId, userId, content, imageUrl, createdAt, user: {...} }
userJoined   → { roomId, userId, fullName }
userLeft     → { roomId, userId }
onlineUsers  → { roomId, userIds: [...], count: 5 }
userTyping   → { roomId, userId, fullName }
userStopTyping → { roomId, userId }
messageSent  → (ack khi gửi thành công)
error        → { message: "..." }
```

**Image trong chat:** Upload `/media/upload` trước → gửi `imageUrl` trong `sendMessage`

---

## ENDPOINT STATUS

| Endpoint | Status | Ghi chú |
|----------|--------|---------|
| GET /users/leaderboard | ✅ | Sort by coinBalance legacy field; UI label hạt gạo |
| POST /auth/apple | ✅ | Apple Sign In |
| GET /banners?platform=ios | ✅ | Carousel banners |
| GET /social-feed | ✅ | Cursor pagination |
| GET /chat-zones/rooms | ✅ | 3 rooms |
| WebSocket /chat | ✅ | Cần thêm iOS CORS |
| WebSocket /social-feed | ✅ | Cần thêm iOS CORS |
