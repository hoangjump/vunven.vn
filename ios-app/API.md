# 📡 API Documentation - iOS App

Base URL: `https://api.hoantien.vn/api/v1`

## Authentication

Tất cả endpoints có đánh dấu 🔐 đều yêu cầu header:

```
Authorization: Bearer {access_token}
```

### Token Refresh

Khi nhận HTTP 401, gọi `/auth/refresh` để lấy token mới.

---

## 🔑 Auth Endpoints

### POST /auth/register

Đăng ký tài khoản mới.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "full_name": "Nguyễn Văn A",
  "phone": "0901234567",
  "referral_code": "REF123ABC"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "user_id": 1,
      "email": "user@example.com",
      "full_name": "Nguyễn Văn A",
      "balance": 0,
      "referral_code": "USER001ABC",
      "is_verified": false
    },
    "tokens": {
      "access_token": "eyJhbGciOiJIUzI1NiIs...",
      "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
      "expires_in": 604800
    }
  }
}
```

### POST /auth/login

Đăng nhập.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "tokens": {
      "access_token": "...",
      "refresh_token": "...",
      "expires_in": 604800
    }
  }
}
```

### POST /auth/logout 🔐

Đăng xuất (invalidate token).

**Response (200):**
```json
{
  "success": true,
  "message": "Đăng xuất thành công"
}
```

### POST /auth/refresh

Refresh access token.

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "access_token": "...",
    "refresh_token": "...",
    "expires_in": 604800
  }
}
```

### POST /auth/reset-password

Yêu cầu reset mật khẩu.

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Email reset mật khẩu đã được gửi"
}
```

### POST /auth/google

Đăng nhập bằng Google.

**Request:**
```json
{
  "access_token": "google_access_token_from_sdk"
}
```

**Response (200):** Same as login

### POST /auth/facebook

Đăng nhập bằng Facebook.

**Request:**
```json
{
  "access_token": "facebook_access_token_from_sdk"
}
```

**Response (200):** Same as login

---

## 👤 User Endpoints

### GET /users/me 🔐

Lấy thông tin user hiện tại.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user_id": 1,
    "email": "user@example.com",
    "full_name": "Nguyễn Văn A",
    "phone": "0901234567",
    "balance": 150000,
    "pending_balance": 50000,
    "referral_code": "USER001ABC",
    "is_verified": true,
    "avatar_url": "https://cdn.example.com/avatar.jpg",
    "rank": {
      "id": 2,
      "name": "Silver",
      "cashback_bonus": 5
    },
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

### PUT /users/me 🔐

Cập nhật profile.

**Request:**
```json
{
  "full_name": "Nguyễn Văn B",
  "phone": "0909876543"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": { ... updated user ... }
}
```

### GET /users/balance 🔐

Lấy chi tiết số dư.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "available_balance": 150000,
    "pending_balance": 50000,
    "total_earned": 500000,
    "total_withdrawn": 300000
  }
}
```

### GET /users/rank 🔐

Lấy thông tin rank của user.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "current_rank": {
      "id": 2,
      "name": "Silver",
      "min_orders": 5,
      "cashback_bonus": 5
    },
    "next_rank": {
      "id": 3,
      "name": "Gold",
      "min_orders": 15,
      "cashback_bonus": 10
    },
    "total_orders": 8,
    "orders_to_next_rank": 7
  }
}
```

### GET /users/ranks 🔐

Lấy danh sách tất cả ranks.

**Response (200):**
```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "Bronze", "min_orders": 0, "cashback_bonus": 0 },
    { "id": 2, "name": "Silver", "min_orders": 5, "cashback_bonus": 5 },
    { "id": 3, "name": "Gold", "min_orders": 15, "cashback_bonus": 10 },
    { "id": 4, "name": "Platinum", "min_orders": 30, "cashback_bonus": 15 },
    { "id": 5, "name": "Diamond", "min_orders": 50, "cashback_bonus": 20 }
  ]
}
```

---

## 💰 Cashback Endpoints

### GET /cashback/transactions 🔐

Lấy lịch sử giao dịch cashback.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| page | int | Trang (default: 1) |
| limit | int | Số item/trang (default: 20) |
| status | string | Filter: pending, confirmed, approved, paid, rejected |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "transaction_id": 101,
        "merchant": {
          "merchant_id": 1,
          "merchant_name": "Shopee",
          "logo_url": "https://..."
        },
        "order_id": "ORD123456",
        "order_amount": 500000,
        "cashback_amount": 25000,
        "status": "pending",
        "purchase_date": "2024-01-20T15:30:00Z",
        "estimated_approval": "2024-03-20T15:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "total_pages": 3
    }
  }
}
```

### GET /cashback/offers 🔐

Lấy danh sách ưu đãi cashback.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "offer_id": 1,
      "merchant": {
        "merchant_id": 1,
        "merchant_name": "Shopee",
        "logo_url": "https://..."
      },
      "title": "Hoàn tiền lên đến 10%",
      "cashback_rate": 10,
      "cashback_type": "percentage",
      "max_cashback": 100000,
      "start_date": "2024-01-01T00:00:00Z",
      "end_date": "2024-12-31T23:59:59Z"
    }
  ]
}
```

---

## 🔗 Link Generator Endpoints

### POST /shopee/generate-link 🔐

Tạo affiliate link Shopee.

**Request:**
```json
{
  "url": "https://shopee.vn/product/123456789"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "original_url": "https://shopee.vn/product/123456789",
    "affiliate_url": "https://s.shopee.vn/abc123?af_id=...",
    "short_url": "https://hoantien.vn/r/abc123"
  }
}
```

### POST /tiktokshop/generate-link 🔐

Tạo affiliate link TikTok Shop.

**Request:**
```json
{
  "url": "https://www.tiktok.com/@shop/product/123"
}
```

**Response (200):** Same format as Shopee

### POST /lazada/generate-link 🔐

Tạo affiliate link Lazada.

**Request:**
```json
{
  "url": "https://www.lazada.vn/products/i123456.html"
}
```

**Response (200):** Same format as Shopee

---

## 🔗 URL Shortener Endpoints

### POST /url-shortener 🔐

Tạo short URL.

**Request:**
```json
{
  "original_url": "https://example.com/very/long/url",
  "title": "My Link"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "url_id": 1,
    "short_code": "abc123",
    "short_url": "https://hoantien.vn/r/abc123",
    "original_url": "https://example.com/very/long/url",
    "title": "My Link",
    "click_count": 0
  }
}
```

### GET /url-shortener 🔐

Lấy danh sách URL của user.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "url_id": 1,
      "short_code": "abc123",
      "short_url": "https://hoantien.vn/r/abc123",
      "original_url": "https://...",
      "title": "My Link",
      "click_count": 150,
      "created_at": "2024-01-15T10:30:00Z"
    }
  ]
}
```

### GET /url-shortener/:shortCode/analytics 🔐

Lấy analytics của URL.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_clicks": 150,
    "unique_visitors": 120,
    "clicks_by_day": [
      { "date": "2024-01-15", "clicks": 50 },
      { "date": "2024-01-16", "clicks": 45 }
    ],
    "top_referrers": [
      { "referrer": "facebook.com", "count": 80 },
      { "referrer": "direct", "count": 40 }
    ],
    "devices": {
      "mobile": 100,
      "desktop": 40,
      "tablet": 10
    }
  }
}
```

---

## 💸 Withdrawal Endpoints

### GET /withdrawal/methods 🔐

Lấy danh sách phương thức rút tiền.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "bank_transfer",
      "name": "Chuyển khoản ngân hàng",
      "min_amount": 50000,
      "max_amount": 50000000,
      "fee": 0,
      "processing_time": "1-3 ngày làm việc"
    },
    {
      "id": "momo",
      "name": "Ví MoMo",
      "min_amount": 10000,
      "max_amount": 10000000,
      "fee": 0,
      "processing_time": "Tức thì"
    }
  ]
}
```

### POST /withdrawal/request 🔐

Tạo yêu cầu rút tiền.

**Request:**
```json
{
  "amount": 100000,
  "method": "bank_transfer",
  "bank_account_id": 1
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "withdrawal_id": 1,
    "amount": 100000,
    "method": "bank_transfer",
    "status": "pending",
    "requested_at": "2024-01-20T10:00:00Z"
  }
}
```

### GET /withdrawal/history 🔐

Lấy lịch sử rút tiền.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| page | int | Trang (default: 1) |
| limit | int | Số item/trang (default: 20) |
| status | string | Filter: pending, processing, completed, rejected |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "withdrawals": [
      {
        "withdrawal_id": 1,
        "amount": 100000,
        "method": "bank_transfer",
        "status": "completed",
        "bank_name": "Vietcombank",
        "account_number": "****1234",
        "requested_at": "2024-01-20T10:00:00Z",
        "completed_at": "2024-01-22T14:30:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

## 🏦 Bank Account Endpoints

### GET /bank-accounts 🔐

Lấy danh sách tài khoản ngân hàng.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "bank_code": "VCB",
      "bank_name": "Vietcombank",
      "account_number": "1234567890",
      "account_name": "NGUYEN VAN A",
      "is_default": true
    }
  ]
}
```

### POST /bank-accounts 🔐

Thêm tài khoản ngân hàng.

**Request:**
```json
{
  "bank_code": "VCB",
  "account_number": "1234567890",
  "account_name": "NGUYEN VAN A"
}
```

### DELETE /bank-accounts/:id 🔐

Xóa tài khoản ngân hàng.

---

## 👥 Referral Endpoints

### GET /referral/stats 🔐

Lấy thống kê giới thiệu.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "referral_code": "USER001ABC",
    "referral_link": "https://hoantien.vn/ref/USER001ABC",
    "total_referrals": 15,
    "active_referrals": 12,
    "total_earnings": 750000,
    "pending_earnings": 50000,
    "commission_rate": 10
  }
}
```

### GET /referral/earnings 🔐

Lấy lịch sử hoa hồng giới thiệu.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "earnings": [
      {
        "id": 1,
        "referred_user": "user***@email.com",
        "amount": 50000,
        "status": "paid",
        "earned_at": "2024-01-15T10:00:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

## 🔔 Notification Endpoints

### GET /api/notifications 🔐

Lấy danh sách thông báo.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| page | int | Trang (default: 1) |
| limit | int | Số item/trang (default: 20) |
| unread_only | bool | Chỉ lấy chưa đọc |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": 1,
        "title": "Cashback đã được duyệt",
        "message": "Đơn hàng ORD123 đã được duyệt. +25,000đ đã được cộng vào tài khoản.",
        "type": "cashback",
        "is_read": false,
        "link_url": "/transactions/101",
        "created_at": "2024-01-20T10:00:00Z"
      }
    ],
    "unread_count": 5,
    "pagination": { ... }
  }
}
```

### PATCH /api/notifications/:id/read 🔐

Đánh dấu đã đọc.

### PATCH /api/notifications/read-all 🔐

Đánh dấu tất cả đã đọc.

---

## 🏪 Merchant Endpoints

### GET /merchants

Lấy danh sách merchants.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| category_id | int | Filter theo danh mục |
| search | string | Tìm kiếm theo tên |
| page | int | Trang |
| limit | int | Số item/trang |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "merchants": [
      {
        "merchant_id": 1,
        "merchant_name": "Shopee",
        "logo_url": "https://...",
        "description": "Sàn thương mại điện tử hàng đầu",
        "max_cashback_rate": 10,
        "category": {
          "id": 1,
          "name": "E-commerce"
        }
      }
    ],
    "pagination": { ... }
  }
}
```

### GET /merchants/featured

Lấy merchants nổi bật.

### GET /merchants/:slug

Lấy chi tiết merchant.

---

## 📂 Category Endpoints

### GET /categories

Lấy danh sách danh mục.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "category_id": 1,
      "category_name": "E-commerce",
      "slug": "e-commerce",
      "icon_url": "https://...",
      "merchant_count": 15
    }
  ]
}
```

---

## Error Responses

### 400 Bad Request

```json
{
  "success": false,
  "error": "VALIDATION_ERROR",
  "message": "Email không hợp lệ",
  "details": [
    { "field": "email", "message": "Email không đúng định dạng" }
  ]
}
```

### 401 Unauthorized

```json
{
  "success": false,
  "error": "UNAUTHORIZED",
  "message": "Token không hợp lệ hoặc đã hết hạn"
}
```

### 403 Forbidden

```json
{
  "success": false,
  "error": "FORBIDDEN",
  "message": "Bạn không có quyền thực hiện hành động này"
}
```

### 404 Not Found

```json
{
  "success": false,
  "error": "NOT_FOUND",
  "message": "Không tìm thấy tài nguyên"
}
```

### 500 Internal Server Error

```json
{
  "success": false,
  "error": "INTERNAL_ERROR",
  "message": "Đã có lỗi xảy ra. Vui lòng thử lại sau."
}
```

---

## Rate Limiting

| Endpoint Type | Limit |
|---------------|-------|
| Auth endpoints | 5 requests/minute |
| General API | 100 requests/minute |
| Link generation | 20 requests/minute |

Response khi exceed:

```
HTTP 429 Too Many Requests
Retry-After: 60
```
