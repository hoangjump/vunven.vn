# VunVen Cashback Platform — Technical Report

> Auto-generated from source code scan. Last updated: 2026-03-17.

---

## 1. Stack & Framework

| Layer | Technology | Version |
|-------|-----------|---------|
| **Backend** | NestJS + TypeORM + TypeScript | NestJS 10.3, TypeORM 0.3.19 |
| **Frontend** | Next.js 14 (App Router) + Tailwind + shadcn/ui | Next.js 14.1.0, React 18.2 |
| **Admin Panel** | Next.js 14 + TipTap + Recharts | Port 3002 |
| **Staff Portal** | Next.js 14 + TipTap | Port 3003 |
| **Events Portal** | Next.js 14 + Phaser.js (game engine) | Port 3004 |
| **Payments** | Next.js 14 + PayOS SDK | Port 3005 |
| **Database** | PostgreSQL 15 | Port 5432 |
| **Cache** | Redis 7 | Port 6379 |
| **CDN** | Cloudflare Workers + R2 | cdn.vunven.vn |
| **iOS App** | Swift 5.9 + SwiftUI | /ios-app |
| **Chrome Extension** | Manifest V3 | /chrome-extension |
| **Runtime** | Node.js 20 (Alpine) | Docker containers |

---

## 2. Cấu trúc thư mục (3 cấp)

```
vunven.vn/
├── backend/
│   ├── src/
│   │   ├── common/              # Shared filters, interceptors, DTOs, cache, events
│   │   ├── config/              # database.config.ts
│   │   ├── modules/
│   │   │   ├── auth/            # JWT + Google + Facebook OAuth
│   │   │   ├── users/           # User management, profiles, ranks
│   │   │   ├── merchants/       # Merchant directory
│   │   │   ├── categories/      # Merchant categories
│   │   │   ├── cashback/        # Cashback transactions
│   │   │   ├── coins/           # Hạt gạo system; legacy backend naming, balance
│   │   │   ├── withdrawal/      # Withdrawal requests
│   │   │   ├── bank-accounts/   # Bank account CRUD
│   │   │   ├── referral/        # Referral system + tiers
│   │   │   ├── tracking/        # Click tracking
│   │   │   ├── shopee/          # Shopee affiliate (8 sub-services)
│   │   │   ├── accesstrade/     # AccessTrade (TikTok, Lazada)
│   │   │   ├── telegram-bot/    # Bot #1 — User notifications
│   │   │   ├── chatbot/         # Shared bot logic
│   │   │   ├── converter-bot/   # Bot #3 — Staff link converter
│   │   │   ├── price-bot/       # Bot #4 — Price history
│   │   │   ├── video-bot/       # Bot #5 — Video downloader
│   │   │   ├── messenger-bot/   # Facebook Messenger webhook
│   │   │   ├── social-feed/     # Posts, likes, comments (WebSocket)
│   │   │   ├── chat-zones/      # Real-time chat rooms (WebSocket)
│   │   │   ├── daily-checkin/   # Daily missions
│   │   │   ├── order-claims/    # Order cashback claims
│   │   │   ├── collections/     # Saved products
│   │   │   ├── rewards/         # Reward campaigns
│   │   │   ├── events/          # Events & minigames
│   │   │   ├── wrapped/         # Year-end wrap
│   │   │   ├── cms/             # Content management
│   │   │   ├── media/           # Media uploads (R2)
│   │   │   ├── url-shortener/   # URL shortener
│   │   │   ├── share-deals/     # Share deal links
│   │   │   ├── flash-deals/     # Flash deals proxy
│   │   │   ├── admin/           # Admin endpoints
│   │   │   ├── platform-config/ # Platform settings + rank configs
│   │   │   ├── extension/       # Chrome extension API
│   │   │   ├── shortcut/        # iOS Shortcuts API
│   │   │   ├── facebook-auth/   # Facebook OAuth
│   │   │   ├── notifications/   # Push notifications
│   │   │   ├── announcements/   # Admin announcements
│   │   │   ├── social-channels/ # Ecosystem links
│   │   │   ├── support-tickets/ # Support ticket system
│   │   │   ├── user-devices/    # Device management
│   │   │   ├── coupons/         # Platform coupons
│   │   │   ├── security/        # Security & audit
│   │   │   ├── mfa/             # Multi-factor auth
│   │   │   ├── payment/         # PayOS payment gateway
│   │   │   └── partner/         # Partner tool (tool.vunven.vn)
│   │   ├── main.ts
│   │   └── app.module.ts
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/                 # 50+ pages (App Router)
│   │   ├── components/          # Reusable components + shadcn/ui
│   │   ├── lib/                 # API client, auth store, utils
│   │   ├── types/               # TypeScript types
│   │   └── styles/              # globals.css
│   ├── next.config.js
│   └── Dockerfile
├── admin-panel/                 # Admin dashboard (:3002)
├── staff-portal/                # Staff portal (:3003)
├── events-portal/               # Events + minigames (:3004)
├── payments/                    # PayOS checkout (:3005)
├── chrome-extension/            # Chrome MV3 extension
├── ios-app/                     # Swift/SwiftUI app
├── cloudflare/                  # CDN worker + R2
├── database/
│   └── migrations/              # 68 SQL migration files
├── scripts/                     # 20 utility scripts
├── docker-compose.yml           # multi-service Docker stack
└── .env                         # Environment config
```

---

## 3. API Layer

### Pattern: REST API
- **Base URL:** `/api/v1`
- **Response format:** `{ success: boolean, data?: any, message?: string }`
- **Validation:** class-validator + class-transformer (whitelist mode)
- **Docs:** Swagger at `/docs` (dev only)

### Middleware Chain (order)
```
1. Trust Proxy (Cloudflare)
2. Cookie Parser
3. DDoS Hardening (HTTP version check, header limits)
4. Global Prefix: /api/v1
5. Helmet (security headers)
6. CORS (13 origins)
7. ValidationPipe (whitelist, transform)
8. GlobalExceptionFilter
9. SlowRequestInterceptor (>3s warning)
10. IdempotencyInterceptor (financial ops)
11. AuditInterceptor (admin actions)
12. ThrottlerGuard (100 req/min)
```

### ALL API Endpoints

#### Auth (`/auth`)
```
POST   /auth/register           # Đăng ký
POST   /auth/login              # Đăng nhập
POST   /auth/refresh            # Refresh JWT
POST   /auth/logout             # Đăng xuất
POST   /auth/google             # Google OAuth
POST   /auth/facebook           # Facebook OAuth
POST   /auth/check-email        # Kiểm tra email tồn tại
GET    /auth/merge-code         # Mã merge tài khoản
POST   /auth/merge-accounts     # Merge tài khoản
POST   /auth/update-fb-email    # Cập nhật email Facebook
```

#### Users (`/users`)
```
GET    /users/me                # Thông tin user hiện tại
PUT    /users/me                # Cập nhật profile
PATCH  /users/me                # Cập nhật partial
GET    /users/balance           # Số dư hạt gạo
GET    /users/referrals         # Danh sách referral
GET    /users/rank              # Hạng hiện tại
GET    /users/ranks             # Tất cả hạng
GET    /users/api-token         # API token (iOS Shortcuts)
POST   /users/api-token         # Tạo API token
DELETE /users/api-token         # Xóa API token
```

#### Merchants (`/merchants`)
```
GET    /merchants               # Danh sách merchant
GET    /merchants/featured      # Merchant nổi bật
GET    /merchants/popular       # Merchant phổ biến
GET    /merchants/search        # Tìm kiếm
GET    /merchants/:id           # Chi tiết merchant
GET    /merchants/:id/offers    # Offers của merchant
```

#### Categories (`/categories`)
```
GET    /categories              # Danh sách danh mục
GET    /categories/:id          # Chi tiết danh mục
```

#### Tracking (`/tracking`)
```
POST   /tracking/click          # Ghi nhận click
GET    /tracking/redirect/:token # Redirect tracking
GET    /tracking/history        # Lịch sử click
```

#### Cashback (`/cashback`)
```
GET    /cashback/offers         # Danh sách ưu đãi
GET    /cashback/offers/:id     # Chi tiết ưu đãi
POST   /cashback/webhook        # Webhook từ affiliate
GET    /cashback/transactions   # Lịch sử giao dịch
GET    /cashback/summary        # Tổng quan cashback
```

#### Hạt gạo / Coins legacy API (`/coins`)
```
GET    /coins/config            # Cấu hình hạt gạo
PUT    /coins/config            # Cập nhật cấu hình hạt gạo (admin)
GET    /coins/balance           # Số dư hạt gạo
GET    /coins/calculate         # Tính hạt gạo từ VNĐ
GET    /coins/transactions      # Lịch sử giao dịch hạt gạo
POST   /coins/convert           # Chuyển cashback → hạt gạo
POST   /coins/withdraw          # Đổi/rút hạt gạo
POST   /coins/add               # Cộng hạt gạo (admin)
POST   /coins/deduct            # Trừ hạt gạo (admin)
GET    /coins/stats             # Thống kê hạt gạo
POST   /coins/migrate           # Migrate dữ liệu
POST   /coins/referral-bonus    # Thưởng referral
```

#### Withdrawal (`/withdrawal`)
```
POST   /withdrawal/request      # Tạo yêu cầu rút tiền
POST   /withdrawal/request-otp  # Gửi OTP xác thực
GET    /withdrawal/history      # Lịch sử rút tiền
GET    /withdrawal/methods      # Phương thức rút
POST   /withdrawal/verify-otp   # Xác thực OTP
GET    /withdrawal/my-limits    # Giới hạn rút
```

#### Bank Accounts (`/bank-accounts`)
```
GET    /bank-accounts           # Danh sách tài khoản
GET    /bank-accounts/:id       # Chi tiết
POST   /bank-accounts           # Thêm tài khoản
PUT    /bank-accounts/:id       # Cập nhật
DELETE /bank-accounts/:id       # Xóa
POST   /bank-accounts/:id/set-default # Đặt mặc định
```

#### Referral (`/referral`)
```
GET    /referral/stats          # Thống kê referral
GET    /referral/earnings       # Thu nhập referral
GET    /referral/tiers          # Bậc referral
GET    /referral/my-tier        # Bậc hiện tại
GET    /referral/tier-history   # Lịch sử bậc
```

#### Shopee — User (`/shopee`)
```
POST   /shopee/generate-link    # Tạo link affiliate
POST   /shopee/generate-links-batch # Tạo batch link
POST   /shopee/price-history    # Lịch sử giá
GET    /shopee/my-orders/:region # Đơn hàng của tôi
GET    /shopee/my-commission/:region # Hoa hồng
GET    /shopee/my-order/:region/:orderSn # Chi tiết đơn
```

#### Shopee — Public (`/public/shopee`)
```
POST   /public/shopee/generate-link   # Tạo link (no auth)
POST   /public/shopee/facebook-link   # Tạo link cho Facebook
```

#### Shopee — Admin (`/admin/shopee`)
```
POST   /admin/shopee/config                  # Tạo config
GET    /admin/shopee/configs                  # Danh sách config
GET    /admin/shopee/config/:id               # Chi tiết config
GET    /admin/shopee/config/region/:region    # Config theo vùng
PUT    /admin/shopee/config/:id               # Cập nhật config
DELETE /admin/shopee/config/:id               # Xóa config
POST   /admin/shopee/config/:id/verify        # Xác minh config
POST   /admin/shopee/config/:region/sync      # Sync orders
GET    /admin/shopee/config/:region/commission-rates # Tỷ lệ hoa hồng
GET    /admin/shopee/stats/:region            # Thống kê
GET    /admin/shopee/orders                   # Đơn hàng
GET    /admin/shopee/affiliate/orders/:region  # Affiliate orders
POST   /admin/shopee/affiliate/sync/:region    # Sync affiliate
POST   /admin/shopee/affiliate/sync-all/:region # Sync all
GET    /admin/shopee/affiliate/order-detail/:region/:orderSn # Chi tiết
GET    /admin/shopee/affiliate/db-orders/:region # DB orders
GET    /admin/shopee/affiliate/commission-stats/:region # Commission stats
POST   /admin/shopee/test/simulate-sync       # Test: simulate sync
POST   /admin/shopee/test/simulate-complete    # Test: simulate complete
POST   /admin/shopee/test/inject-real-data     # Test: inject data
POST   /admin/shopee/test/send-inject-summary  # Test: send summary
```

#### Payment (`/payment`)
```
POST   /payment/create          # Tạo thanh toán (PayOS)
POST   /payment/webhook         # Webhook PayOS
GET    /payment/:orderCode      # Chi tiết thanh toán
GET    /payment/user/list       # Lịch sử thanh toán
POST   /payment/:orderCode/cancel # Hủy thanh toán
```

#### Social Feed (`/social-feed`)
```
GET    /social-feed             # Danh sách bài viết
GET    /social-feed/:postId     # Chi tiết bài viết
POST   /social-feed             # Đăng bài
DELETE /social-feed/:postId     # Xóa bài
POST   /social-feed/:postId/like # Like/unlike
GET    /social-feed/:postId/comments # Bình luận
POST   /social-feed/:postId/comments # Thêm bình luận
DELETE /social-feed/:postId/comments/:commentId # Xóa bình luận
```

#### Chat Zones (`/chat-zones`)
```
GET    /chat-zones              # Danh sách phòng chat
GET    /chat-zones/:id          # Chi tiết phòng
POST   /chat-zones              # Tạo phòng (admin)
WS     /chat-zones              # WebSocket real-time
```

#### Partner — Authenticated (`/partner`)
```
POST   /partner/register        # Đăng ký partner
GET    /partner/profile         # Thông tin profile
PUT    /partner/profile         # Cập nhật profile
POST   /partner/api-key/generate # Tạo API key
POST   /partner/api-key/rotate  # Xoay API key
DELETE /partner/api-key          # Thu hồi API key
POST   /partner/subscribe       # Đăng ký gói
GET    /partner/subscription    # Thông tin gói
POST   /partner/subscription/cancel # Hủy gia hạn
PUT    /partner/subscription    # Cập nhật gói
POST   /partner/pages           # Tạo landing page
GET    /partner/pages           # Danh sách pages
PUT    /partner/pages/:pageId   # Cập nhật page
DELETE /partner/pages/:pageId   # Xóa page
GET    /partner/analytics       # Analytics tổng quan
```

#### Partner — API (x-partner-key header)
```
POST   /partner/convert         # Chuyển đổi link affiliate
POST   /partner/convert/batch   # Chuyển đổi batch (max 50)
GET    /partner/usage           # API usage tháng này
```

#### Partner — Public (`/public/tool`)
```
GET    /public/tool/go/:pageId  # Redirect + track click
GET    /public/tool/:slug       # Landing page by slug
```

#### Partner — Admin (`/admin/partners`)
```
GET    /admin/partners          # Danh sách partners
GET    /admin/partners/stats    # Thống kê
PUT    /admin/partners/:id/status # Cập nhật trạng thái
PUT    /admin/partners/:id/tier   # Cập nhật tier
```

#### Other Endpoints
```
# Daily Checkin
GET    /daily-checkin/today     # Nhiệm vụ hôm nay
POST   /daily-checkin/click     # Check-in
GET    /daily-checkin/history   # Lịch sử

# Order Claims
POST   /order-claims            # Nhập đơn hoàn tiền
GET    /order-claims            # Danh sách đơn
GET    /order-claims/:id        # Chi tiết đơn

# Collections
GET    /collections             # Bộ sưu tập
POST   /collections             # Tạo bộ sưu tập
POST   /collections/:id/items   # Thêm item

# URL Shortener
POST   /url-shortener           # Tạo link rút gọn
GET    /s/:shortCode            # Redirect (no /api/v1 prefix)

# CMS
GET    /cms/pages               # Danh sách trang
GET    /cms/pages/:slug         # Chi tiết trang

# Media
POST   /media/upload            # Upload media (R2)
GET    /media/:id               # Lấy media

# Announcements
GET    /announcements           # Thông báo
GET    /announcements/latest    # Thông báo mới nhất

# Notifications
GET    /notifications           # Push notifications
PUT    /notifications/:id/read  # Đánh dấu đã đọc

# Support Tickets
POST   /support-tickets         # Tạo ticket
GET    /support-tickets         # Danh sách ticket

# Coupons
GET    /coupons                 # Danh sách mã
POST   /coupons/:code/claim     # Claim mã

# MFA
POST   /mfa/enable              # Bật MFA
POST   /mfa/verify              # Xác thực MFA
POST   /mfa/disable             # Tắt MFA

# Telegram Bot
POST   /telegram-bot/webhook    # Telegram webhook

# Extension (Chrome)
POST   /extension/generate-link # Tạo link từ extension
GET    /extension/user          # User info

# Shortcut (iOS)
POST   /shortcut/convert        # Convert link từ Shortcuts

# Admin
GET    /admin/stats             # Dashboard stats
GET    /admin/system-status     # System health
GET    /admin/users             # Quản lý users
```

### Cách tạo endpoint mới

```bash
# 1. Tạo module
backend/src/modules/{feature-name}/
├── {feature-name}.module.ts
├── {feature-name}.controller.ts
├── {feature-name}.service.ts
├── entities/{feature-name}.entity.ts
└── dto/create-{feature-name}.dto.ts

# 2. Controller convention
@Controller('{feature-name}')
@UseGuards(JwtAuthGuard)     # Auth required
@UseGuards(AdminGuard)       # Admin only

# 3. Import trong app.module.ts
import { FeatureModule } from '@modules/{feature-name}/{feature-name}.module';
```

---

## 4. Database

### ORM: TypeORM 0.3.19
- **Driver:** pg 8.11.3
- **Connection:** PostgreSQL 15
- **Schema:** `database/migrations/` (68 sequential SQL files)
- **Entity convention:** `@Column({ name: 'column_name' })` (manual snake_case)
- **Synchronize:** false (manual migrations only)

### Main Tables

| Table | Mô tả |
|-------|--------|
| `users` | Tài khoản user (email, password, OAuth, balance, rank) |
| `merchants` | Danh mục merchant |
| `categories` | Danh mục sản phẩm |
| `cashback_transactions` | Giao dịch cashback (PENDING → CONFIRMED → APPROVED → PAID) |
| `coin_transactions` | Lịch sử hạt gạo; `coin_*` là tên bảng legacy (CASHBACK, WITHDRAW, BONUS, REFERRAL...) |
| `withdrawal_requests` | Yêu cầu rút tiền |
| `bank_accounts` | Tài khoản ngân hàng |
| `click_tracking` | Tracking click affiliate |
| `shopee_configs` | Cấu hình Shopee affiliate (region, cookies, API keys) |
| `shopee_orders` | Đơn hàng Shopee đã sync |
| `accesstrade_conversions` | Đơn hàng AccessTrade |
| `referral_tiers` | Bậc referral |
| `url_shortener` | Link rút gọn |
| `cms_pages` | Nội dung CMS |
| `media` | Media uploads |
| `social_posts` | Bài viết cộng đồng |
| `social_comments` | Bình luận |
| `chat_rooms` | Phòng chat |
| `chat_messages` | Tin nhắn chat |
| `daily_checkin_clicks` | Check-in hàng ngày |
| `order_claims` | Đơn nhập hoàn tiền |
| `collections` | Bộ sưu tập sản phẩm |
| `announcements` | Thông báo admin |
| `share_deals` | Share deal links |
| `flash_deals` | Flash deal proxy |
| `events` | Sự kiện + minigames |
| `platform_configs` | Cấu hình platform |
| `rank_configs` | Cấu hình hạng |
| `product_price_history` | Lịch sử giá sản phẩm |
| `price_alerts` | Cảnh báo giá |
| `support_tickets` | Ticket hỗ trợ |
| `user_devices` | Thiết bị + push token |
| `coupons` | Mã giảm giá |
| `security_logs` | Audit log |
| `login_history` | Lịch sử đăng nhập |
| `user_sessions` | Phiên đăng nhập |
| `payment_records` | Giao dịch PayOS |
| `partner_profiles` | Hồ sơ partner |
| `partner_subscriptions` | Gói đăng ký partner |
| `partner_landing_pages` | Landing pages (contentJson JSONB) |
| `partner_api_usage` | API usage tracking |
| `partner_creatives` | Creative assets |

---

## 5. Auth System

### JWT Authentication
```
Access Token:  1h (configurable via JWT_EXPIRES_IN)
Refresh Token: 7d (configurable via JWT_REFRESH_EXPIRES_IN)
Hashing:       bcrypt
Cookie:        tv_at (cross-subdomain, HttpOnly)
```

### OAuth Providers
- **Google:** Passport-Google (client-side token exchange)
- **Facebook:** Passport-Facebook + Messenger integration

### Guards & Decorators
```typescript
@UseGuards(JwtAuthGuard)       // JWT required
@UseGuards(AdminGuard)         // Admin role required
@UseGuards(RolesGuard)         // Role-based access
@UseGuards(PartnerGuard)       // Partner profile required
@UseGuards(PartnerApiKeyGuard) // x-partner-key header
@CurrentUser()                 // Extract user from request
@Roles('admin', 'staff')       // Required roles
@IdempotencyKey()              // Idempotent financial ops
```

### CAPTCHA
- **Cloudflare Turnstile** on register + login

### MFA
- **TOTP** via otplib (optional, user-enabled)

---

## 6. Shopee Code

### Module: `backend/src/modules/shopee/`

```
shopee/
├── shopee.module.ts              # Module definition
├── shopee.service.ts             # Facade: delegates to 8 sub-services
├── shopee.controller.ts          # Admin endpoints (21 routes)
├── shopee-user.controller.ts     # User endpoints (6 routes)
├── public-shopee.controller.ts   # Public endpoints (generate-link, facebook-link)
├── facebook-redirect.controller.ts # /facebook page redirect
├── services/
│   ├── shopee-config.service.ts  # Config CRUD, encoding, verification
│   ├── shopee-link.service.ts    # Affiliate link generation (single/batch/Facebook)
│   ├── shopee-order-sync.service.ts # Order syncing, hạt gạo credits (legacy coin fields)
│   ├── shopee-query.service.ts   # Order queries, stats
│   ├── shopee-price.service.ts   # Price history proxy
│   ├── shopee-test.service.ts    # Simulation & inject
│   ├── shopee-health.service.ts  # Cookie health check (cron: every minute)
│   └── shopee-alert.service.ts   # Telegram admin alerts
├── entities/
│   ├── shopee-config.entity.ts   # region, appId, secret, cookies, affiliateId
│   └── shopee-order.entity.ts    # orderSn, shopId, itemId, commission, status
├── dto/
│   ├── create-shopee-config.dto.ts
│   ├── update-shopee-config.dto.ts
│   ├── generate-affiliate-link.dto.ts
│   └── price-history.dto.ts
└── index.ts
```

### Affiliate Link Format
```
https://s.shopee.vn/an_redir?origin_link={encoded_url}&affiliate_id={id}&sub_id={tracking}
```

### Partner Tool Facebook Mode (client-side link generation)
```typescript
// frontend/src/app/partner-tool/PartnerLandingPage.tsx
// Normalizes URL → extracts origin_link from nested affiliates → builds clean affiliate URL
const affLink = `https://s.shopee.vn/an_redir?origin_link=${encodedUrl}&affiliate_id=${affiliateId}&sub_id=${subId}`;
// sub_id = {nickname}-{value2}-{value3}-{value4}-{value5}
```

---

## 7. Config (Environment Variables)

```bash
# Database
POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, DATABASE_SSL

# Redis
REDIS_PASSWORD

# JWT
JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN, ENCRYPTION_KEY

# Business
MIN_WITHDRAWAL_AMOUNT, REFERRAL_BONUS, COMMISSION_USER_RATE

# OAuth & CAPTCHA
GOOGLE_CLIENT_ID, CLOUDFLARE_TURNSTILE_SECRET_KEY, CLOUDFLARE_TURNSTILE_SITE_KEY
FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, FACEBOOK_PAGE_ACCESS_TOKEN
MESSENGER_PAGE_ACCESS_TOKEN, MESSENGER_VERIFY_TOKEN

# Telegram (5 bots)
TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, TELEGRAM_LINK_CODE_EXPIRY_MINUTES
ADMIN_TELEGRAM_BOT_TOKEN, ADMIN_TELEGRAM_CHAT_ID
PRICE_BOT_TOKEN, CONVERTER_BOT_TOKEN, VIDEO_BOT_TOKEN, VIDEO_BOT_ADMIN_IDS

# URLs
FRONTEND_URL, SHORT_URL_BASE, PUBLIC_API_KEYS, WEBHOOK_SECRETS, WEBHOOK_BOT_USER_ID

# Cloudflare R2
R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL

# PayOS
PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, PAYOS_WEBHOOK_URL

# Cloudflare Tunnel
CLOUDFLARE_TUNNEL_TOKEN

# Fallback
IMGBB_API_KEY
```

### Ports
| Service | Port |
|---------|------|
| Backend API | 3000 |
| Frontend | 3001 |
| Admin Panel | 3002 |
| Staff Portal | 3003 |
| Events Portal | 3004 |
| Payments | 3005 |
| PostgreSQL | 5432 |
| Redis | 6379 |
| Deploy Webhook | 9000 |

---

## 8. Cron Jobs & Scheduled Tasks

```typescript
// 1. Shopee Order Sync — Every minute
@Cron(CronExpression.EVERY_MINUTE)
handleAutoSync()
// Checks all Shopee & AccessTrade configs, syncs if interval passed

// 2. Shopee Cookie Health — Every minute
@Cron(CronExpression.EVERY_MINUTE)
checkShopeeCookiesHealth()
// Alerts admin via Telegram if cookies expire

// 3. Daily Checkin Verify — Every 6 hours
@Cron('0 */6 * * *')
handleAutoVerify()
// Verifies pending checkin clicks, distributes streak bonuses

// 4. Order Claims Verify — 08:15 and 20:15 daily
@Cron('15 8,20 * * *')
handleAutoVerify()
// Verifies order claims (24-48h per order)

// 5. Share Deals Monthly Rewards — Day 4, 00:05
@Cron('5 0 4 * *')
distributeMonthlyRewards()
// Distributes rewards for previous month's share deals
```

### Docker Backup Cron
```bash
# cashback_backup container
0 2 * * * /scripts/backup.sh  # Daily at 2:00 AM
```

---

## 9. Frontend

### Main Frontend (vunven.vn)
- **Framework:** Next.js 14 (App Router)
- **State:** Zustand (auth) + React Query (data)
- **HTTP Client:** Axios with interceptors
- **Styling:** Tailwind CSS + shadcn/ui (Radix)
- **Icons:** lucide-react
- **Real-time:** Socket.IO client
- **50+ pages** in `/src/app/`

### API Client Pattern
```typescript
// frontend/src/lib/api.ts
const api = axios.create({ baseURL: `${NEXT_PUBLIC_API_URL}` });

// Request: auto-add Bearer token
// Response: auto-refresh JWT on 401
// Auth cookies: cross-subdomain (tv_at, tv_rt)
```

### Other Frontends
| App | Port | Framework | Purpose |
|-----|------|-----------|---------|
| Admin Panel | 3002 | Next.js 14 + Recharts + TipTap | Admin dashboard |
| Staff Portal | 3003 | Next.js 14 + TipTap | Staff operations |
| Events Portal | 3004 | Next.js 14 + Phaser.js | Minigames |
| Payments | 3005 | Next.js 14 + PayOS SDK | Payment checkout |

---

## 10. Deploy

### Architecture
```
Dev (Mac) → git push → GitHub → Deploy Webhook → Server (Windows + Docker)
                                                      ↓
                                              Cloudflare Tunnel
                                                      ↓
                                              9 Docker containers
```

### Docker Compose: 9 Containers
```yaml
cashback_postgres     # PostgreSQL 15
cashback_redis        # Redis 7
cashback_backend      # NestJS API (:3000)
cashback_frontend     # Next.js (:3001)
cashback_admin        # Admin Panel (:3002)
cashback_staff        # Staff Portal (:3003)
cashback_events       # Events Portal (:3004)
cashback_cloudflared  # Cloudflare Tunnel
cashback_backup       # Auto backup (cron 2AM)
```

### Deploy Webhook
```bash
# scripts/deploy-webhook.js — Node.js HTTP server (:9000)
# Trigger: POST https://deploy.vunven.vn/?secret=xxx&action=deploy&service=frontend

# Flow:
# 1. Verify secret
# 2. Maintenance mode ON
# 3. git pull origin main
# 4. docker-compose build {service}
# 5. docker-compose up -d {service}
# 6. Health check (backend: /api/v1/health)
# 7. Maintenance mode OFF
# Auto-rollback if backend health check fails
```

### Domain Routing (Cloudflare Tunnel)
```
vunven.vn          → frontend:3001
api.vunven.vn      → backend:3000
admin.vunven.vn    → admin:3002
nhanvien.vunven.vn → staff:3003
events.vunven.vn   → events:3004
payments.vunven.vn → payments:3005
tool.vunven.vn     → frontend:3001 (middleware rewrite → /partner-tool/*)
deploy.vunven.vn   → deploy-webhook:9000
```
