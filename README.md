# Vun Ven — Shopping Rewards Platform

> Nền tảng mua sắm nhận **hạt gạo thưởng** cho thị trường Việt Nam.
> Người dùng mua qua link đối tác, nhận hạt gạo theo điều kiện ghi nhận, rồi đổi thưởng khi đủ điều kiện.

[![NestJS](https://img.shields.io/badge/NestJS-10.3-red.svg)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14.1-black.svg)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue.svg)](https://postgresql.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](https://docs.docker.com/compose/)

---

## 📋 Features

### Core
- 🛒 **Merchant Directory** — 1000+ partner stores (Shopee, TikTok Shop, Lazada)
- 🌾 **Hạt gạo Rewards** — Flexible conversion rate (10 VNĐ = 1 hạt gạo)
- 🔗 **Tracking** — Auto click tracking & affiliate attribution
- 🎁 **Rewards** — Đổi thưởng với admin approval workflow
- 👥 **Referral Program** — 5% commission per referral purchase
- 🏆 **Rank System** — 5 ranks (Tập Sự → Cao Thủ → Tinh Anh → Quán Quân → Bậc Thầy)

### Engagement
- ✅ **Daily Check-in** — Nhiệm vụ hàng ngày nhận hạt gạo
- 📋 **Order Claims** — Nhập đơn nhận hạt gạo thủ công
- 📂 **Collections** — Lưu sản phẩm + bộ sưu tập
- 🎁 **Rewards** — Reward campaigns
- 🎮 **Events & Minigames** — events.vunven.vn
- 🎅 **Wrapped** — Year-end review (Spotify-style)

### Social
- 📱 **Social Feed** — Posts, likes, comments (WebSocket real-time)
- 💬 **Chat Zones** — Real-time chat rooms (WebSocket)
- 📢 **Social Channels** — Kênh thông tin hệ sinh thái (Telegram, Zalo, Facebook)
- 📰 **Announcements** — Thông báo admin + likes/comments

### Bots & Notifications
- 🤖 **Telegram Bot #1** — User notifications (hạt gạo, đổi thưởng)
- 🚨 **Telegram Bot #2** — Admin alerts (errors, new users)
- 🔗 **Telegram Bot #3** — Staff link converter (Shopee/TikTok/Lazada → affiliate + Vun Vén short link)
- 💲 **Telegram Bot #4** — Price history lookup
- 🎬 **Telegram Bot #5** — Video downloader (Shopee & TikTok)
- 📩 **Messenger Bot** — Facebook Messenger webhook

### Tools & Apps
- 📊 **Admin Dashboard** — admin.vunven.vn (transactions, users, settings)
- 👷 **Staff Portal** — nhanvien.vunven.vn (CMS, moderation)
- 📱 **iOS App** — Native SwiftUI app
- 🧩 **Chrome Extension** — Auto-detect & convert affiliate links
- 🌐 **CMS** — Blog, FAQ, careers, SEO pages

---

## 🏗️ Architecture

```
Browser/App
    ↓
  Cloudflare Tunnel (cloudflared)
    ├── Frontend       (Next.js :3001)  → vunven.vn
    ├── Admin Panel    (Next.js :3002)  → admin.vunven.vn
    ├── Staff Portal   (Next.js :3003)  → nhanvien.vunven.vn
    ├── Events Portal  (Next.js :3004)  → events.vunven.vn
    └── Backend API    (NestJS  :3000)  → api.vunven.vn/api/v1
           ├── PostgreSQL (vunven_platform)
           ├── Redis (sessions, cache)
           ├── Telegram Bot API
           ├── Shopee / AccessTrade Affiliate API
           └── Cloudflare R2 (media CDN)
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | NestJS 10, TypeORM, Passport JWT, class-validator |
| Frontend | Next.js 14 (App Router), React 18, TailwindCSS, Zustand, TanStack Query |
| Admin Panel | Next.js 14, TailwindCSS, shadcn/ui |
| Staff Portal | Next.js 14, TailwindCSS |
| Events Portal | Next.js 14, Phaser 3 (minigames) |
| Database | PostgreSQL 15, Redis 7 |
| iOS | Swift, SwiftUI |
| Extension | Chrome MV3 |
| DevOps | Docker Compose, Cloudflare Tunnel + R2 |

### Backend Modules (38 modules)

```
backend/src/modules/
│
│── Core: auth, users, merchants, categories
│── Finance: cashback, coins, withdrawal, bank-accounts, referral, tracking
│── Affiliate: shopee (8 sub-services), accesstrade
│── Bots: telegram-bot, chatbot, converter-bot, price-bot, messenger-bot, notifications
│── Social: social-feed, chat-zones, social-channels, announcements
│── Engagement: daily-checkin, order-claims, collections, rewards, events, wrapped
│── Content: cms, media, url-shortener, share-deals, flash-deals
└── Admin: admin, platform-config, extension, facebook-auth, shortcut
```

### Docker Containers (multi-service stack)

| Container | Service | Port | Domain |
|-----------|---------|------|--------|
| `cashback_backend` | NestJS API | 3000 | api.vunven.vn |
| `cashback_frontend` | Next.js Website | 3001 | vunven.vn |
| `cashback_admin` | Admin Panel | 3002 | admin.vunven.vn |
| `cashback_staff` | Staff Portal | 3003 | nhanvien.vunven.vn |
| `cashback_events` | Events Portal | 3004 | events.vunven.vn |
| `cashback_postgres` | PostgreSQL 15 | 5432 | — |
| `cashback_redis` | Redis 7 | 6379 | — |
| `cashback_cloudflared` | Cloudflare Tunnel | — | ✔️ Routes all domains |
| `cashback_backup` | Auto backup (cron) | — | — |

---

### Prerequisites

- Docker & Docker Compose
- Git
- Node.js 20+ (for local development)

### 1. Clone & Setup

```bash
git clone https://github.com/hoangjump/VunVen.git
cd vunven.vn

# Copy environment file
cp .env.example .env
# → Chỉnh sửa .env (xem hướng dẫn Environment Variables bên dưới)
```

### 2. Start (Production — Docker)

```bash
# Start tất cả services
docker-compose up -d

# Xem logs
docker logs cashback_backend 2>&1 | tail -30
docker logs cashback_frontend 2>&1 | tail -10
```

**Lần đầu khởi tạo DB:**
- Nếu có backup trong `backups/` → tự động restore bản mới nhất
- Nếu không có backup → tự chạy 45+ migrations + seed data

### 3. Build từng service (khi cần)

```bash
# Chỉ build lại service thay đổi
docker-compose build backend && docker-compose up -d backend
docker-compose build frontend && docker-compose up -d frontend
docker-compose build admin && docker-compose up -d admin
```

### 4. Access

| Service | URL | Mô tả |
|---------|-----|-------|
| Frontend | http://localhost:3001 | Website chính |
| Backend API | http://localhost:3000/api/v1 | REST API |
| Admin Panel | http://localhost:3002 | Quản trị viên |
| Staff Portal | http://localhost:3003 | Nhân viên |
| Events Portal | http://localhost:3004 | Sự kiện & minigames |
| PostgreSQL | localhost:5432 | DB (user: postgres) |
| Redis | localhost:6379 | Cache |

### 5. Development (Local)

```bash
# Start DB + Redis only
docker-compose up -d postgres redis

# Backend
cd backend && npm install && npm run start:dev

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

### 6. Development (Remote DB via Tailscale)

Khi dev trên Mac mà data nằm trên server production (Windows), dùng **Tailscale** (free mesh VPN) để kết nối DB:

```bash
# 1. Install Tailscale trên cả Mac và Server → login cùng account
# 2. Ghi IP Tailscale của server (ví dụ: 100.124.203.91)

# 3. Query DB production từ Mac
PGPASSWORD=postgres psql -h 100.124.203.91 -U postgres -d vunven_platform

# 4. (Optional) Chạy backend local trỏ vào production DB
# Tạo backend/.env với DATABASE_HOST=100.124.203.91
cd backend && npm run start:dev
```

**Workflow chính (không cần chạy local):**
```
Mac (VS Code) → git push → GitHub CI → merge → CD auto deploy → Server
```

File `docker-compose.dev.yml` và `backend/.env` là optional — chỉ dùng khi cần test local.

---

## 🔧 Environment Variables

Copy `.env.example` → `.env` và điền các giá trị:

```env
# === Database ===
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres          # ← Đổi cho production!
POSTGRES_DB=vunven_platform

# === JWT ===
JWT_SECRET=your-super-secret-key    # ← BẮT BUỘC đổi!
JWT_REFRESH_SECRET=your-refresh-key # ← BẮT BUỘC đổi!
ENCRYPTION_KEY=your-encryption-key  # ← BẮT BUỘC đổi!

# === Google OAuth ===
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com

# === Cloudflare ===
CLOUDFLARE_TURNSTILE_SITE_KEY=xxx
CLOUDFLARE_TURNSTILE_SECRET_KEY=xxx
CLOUDFLARE_TUNNEL_TOKEN=xxx

# === R2 Storage (CDN) ===
R2_ACCOUNT_ID=xxx
R2_ACCESS_KEY_ID=xxx
R2_SECRET_ACCESS_KEY=xxx

# === Telegram Bots ===
TELEGRAM_BOT_TOKEN=xxx              # Bot #1 — User notifications
ADMIN_TELEGRAM_BOT_TOKEN=xxx        # Bot #2 — Admin alerts
ADMIN_TELEGRAM_CHAT_ID=xxx
CONVERTER_BOT_TOKEN=xxx             # Bot #3 — Staff link converter
PRICE_BOT_TOKEN=xxx                 # Bot #4 — Price history lookup
VIDEO_BOT_TOKEN=xxx                 # Bot #5 — Video downloader
VIDEO_BOT_ADMIN_IDS=xxx             # Bot #5 — Admin chat IDs (comma-separated)

# === Facebook ===
FACEBOOK_APP_ID=xxx
FACEBOOK_APP_SECRET=xxx

# Xem .env.example để biết đầy đủ các biến
```

---

## 💾 Backup & Restore

### Smart Database Init

Khi postgres container khởi tạo DB mới (volume trống), script `scripts/db-init.sh` tự động:

```
1. Tìm backup mới nhất trong backups/
2. Có backup  → restore (schema + data đầy đủ)
3. Không có   → chạy 45+ migrations + seeds (fresh setup)
```

### Backup Commands

```bash
# Backup ngay
./scripts/backup.sh

# Setup auto backup (2:00 AM mỗi ngày, macOS launchd)
./scripts/setup-auto-backup.sh

# Kiểm tra auto backup
launchctl list | grep cashback

# Xem backups
ls -lh backups/
```

### Restore

```bash
# Hiện danh sách + chọn restore
./scripts/restore.sh

# Hoặc chỉ định file
./scripts/restore.sh backups/backup_20260217_233729.sql.gz
```

### Chuyển sang máy mới

```bash
# Máy cũ: backup
./scripts/backup.sh

# Copy toàn bộ project (bao gồm backups/) sang máy mới

# Máy mới: chỉ cần
docker-compose up -d
# → Tự động detect backup và restore! Không cần thao tác gì thêm.
```

### ⚠️ Docker Volumes

| Hành động | Data mất? |
|-----------|-----------|
| `docker-compose build` | ❌ Không |
| `docker-compose restart` | ❌ Không |
| `docker-compose down` | ❌ Không |
| `docker-compose down -v` | ⚡ **MẤT** |
| Xóa volume trong Docker Desktop | ⚡ **MẤT** |

> **→ Luôn `./scripts/backup.sh` trước khi xóa volumes!**

---

## 📊 Business Rules

| Rule | Value |
|------|-------|
| Hạt gạo Rate | 10 VNĐ = 1 hạt gạo |
| Min Withdrawal | 10,000 VNĐ |
| Referral Bonus | 50,000 VNĐ |
| Commission Split | 60% user / 40% platform (configurable by rank) |
| Cashback Pending | 30-90 days |
| Click Tracking TTL | 30 days |

---

## 🔗 Public APIs

### URL Shortener

```bash
curl -X POST "https://api.vunven.vn/api/v1/public/shorten" \
  -H "X-API-Key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://shopee.vn/product/123"}'
```

### Social Feed Webhook

```bash
curl -X POST "https://api.vunven.vn/api/v1/webhook/social-feed" \
  -H "X-Webhook-Secret: YOUR_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"content": "�� Khuyến mãi hot!"}'
```

---

## 🧪 Docker Commands

```bash
# Build & restart 1 service
docker-compose build backend && docker-compose up -d backend
docker-compose build frontend && docker-compose up -d frontend

# Logs
docker logs cashback_backend 2>&1 | tail -30
docker logs cashback_backend 2>&1 | grep -i error | tail -10

# DB query trực tiếp
docker exec cashback_postgres psql -U postgres -d vunven_platform -c "SELECT count(*) FROM users"

# Admin JWT token (testing)
docker exec cashback_backend node -e "
  const jwt = require('jsonwebtoken');
  console.log(jwt.sign(
    { sub: 2, email: 'admin@vunven.vn', role: 'super_admin', type: 'access' },
    process.env.JWT_SECRET, { expiresIn: '1h' }
  ));
"
```

---

## 📁 Project Structure

```
vunven.vn/
├── backend/            # NestJS API server (:3000)
├── frontend/           # Next.js main website (:3001)
├── admin-panel/        # Next.js admin dashboard (:3002)
├── staff-portal/       # Next.js staff tools (:3003)
├── events-portal/      # Next.js events + minigames (:3004)
├── ios-app/            # Swift/SwiftUI iOS app
├── chrome-extension/   # Chrome MV3 extension
├── cloudflare/         # Cloudflare Workers (CDN)
├── nginx/              # (deprecated — using Cloudflare Tunnel)
├── database/
│   ├── migrations/     # 45+ SQL migration files
│   └── seeds/          # Seed data
├── scripts/
│   ├── backup.sh       # Manual backup
│   ├── restore.sh      # Restore from backup
│   ├── db-init.sh      # Smart DB init (auto backup/migrate)
│   ├── deploy-webhook.js     # Deploy webhook server (Node.js)
│   ├── rollback.js           # Quick rollback (Node.js)
│   ├── setup-auto-backup.sh  # Setup daily cron
│   └── sync-db-from-server.sh # Sync DB from server to local
├── backups/            # Database backup files (.sql.gz)
├── docker-compose.yml  # All services
├── .env.example        # Environment template
└── .github/
    ├── copilot-instructions.md  # AI agent context
    └── workflows/
        ├── ci.yml               # CI: test/build on PR
        └── deploy.yml           # CD: auto deploy on merge
```

---

## 🔄 CI/CD Pipeline

### Flow

```
Dev (Mac — chỉ code, không cần Docker)
    ↓
git push feature branch → GitHub PR
    ↓
CI (GitHub Actions) → TypeScript check + build (backend, frontend, admin)
    ↓
Merge PR to main → CD auto-detect changed services
    ↓
Webhook → Cloudflare Tunnel → Home Server (Windows + Docker)
    ↓
checkout đúng commit từ GitHub Actions + docker-compose build + restart + health check
    ↓
Production (vunven.vn)

Dev DB access: Mac ←→ Tailscale VPN ←→ Server PostgreSQL (100.124.203.91:5432)
```

### Branch Strategy

| Branch | Purpose | Deploy |
|--------|---------|--------|
| `main` | Production (protected) | Auto deploy on merge |
| `feat/*` | New features | PR → CI → review → merge |
| `fix/*` | Bug fixes | PR → CI → merge |
| `hotfix/*` | Critical fixes | PR → fast merge |

### Commands

```bash
# Normal workflow
git checkout -b feat/ten-feature
git push origin feat/ten-feature
# → Tạo PR trên GitHub → CI pass → Merge → Auto deploy

# Rollback khi sự cố
node scripts/rollback.js                    # Về commit trước
node scripts/rollback.js abc1234            # Về commit cụ thể
node scripts/rollback.js --yes              # Không cần confirm
curl -X POST "https://deploy.vunven.vn/deploy?secret=xxx&action=rollback"  # Remote rollback
```

### GitHub Secrets Required

| Secret | Description |
|--------|-------------|
| `DEPLOY_WEBHOOK_URL` | `https://deploy.vunven.vn/deploy` |
| `DEPLOY_SECRET` | Webhook auth secret |



---

## 📱 User Pages (vunven.vn)

| Route | Mô tả |
|-------|--------|
| `/` | Landing page |
| `/login`, `/register` | Đăng nhập / Đăng ký |
| `/dashboard` | Dashboard (số dư, giao dịch, hạt gạo, rank) |
| `/merchants`, `/categories` | Danh sách merchant & danh mục |
| `/deals`, `/coupons`, `/flash-deals` | Khuyến mãi & deal hot |
| `/generate-link` | Tạo link nhận hạt gạo |
| `/transactions` | Lịch sử giao dịch |
| `/withdraw`, `/withdrawal` | Đổi thưởng |
| `/profile`, `/settings` | Tài khoản |
| `/rank` | Hệ thống rank & ưu đãi |
| `/referral` | Giới thiệu bạn bè |
| `/nhap-don` | Nhập đơn nhận hạt gạo |
| `/saved`, `/collections` | Sản phẩm đã lưu |
| `/social` | Kênh thông tin hệ sinh thái |
| `/community` | Social feed |
| `/announcements` | Thông báo |
| `/share-deals` | Chia sẻ deal |
| `/wrapped` | Year-end wrap |
| `/blog`, `/faq`, `/about` | CMS pages |
| `/s/:code` | Short URL redirect |
| `/welcome-extension` | Chrome Extension onboarding |

---

## 🔐 Admin Panel (admin.vunven.vn)

| Route | Mô tả |
|-------|--------|
| `/dashboard` | Tổng quan stats |
| `/dashboard/users` | Quản lý users (tìm kiếm, sửa, điều chỉnh hạt gạo) |
| `/dashboard/staff` | Quản lý nhân viên |
| `/dashboard/transactions` | Duyệt giao dịch (pending → confirm → approve) |
| `/dashboard/withdrawals` | Duyệt đổi thưởng |
| `/dashboard/platforms` | Cấu hình Shopee/AccessTrade |
| `/dashboard/settings` | Hạt gạo rate, rank configs |
| `/dashboard/announcements` | Quản lý thông báo |
| `/dashboard/social-channels` | Quản lý kênh thông tin |
| `/dashboard/cms/*` | CMS (posts, SEO, careers, FAQ, contacts) |
| `/dashboard/social-feed` | Moderation social feed |
| `/dashboard/chat-zones` | Quản lý chat rooms |
| `/dashboard/events` | Quản lý events & minigames |

---

## 🤖 Telegram Bots

| Bot | Env Var | Mục đích |
|-----|---------|----------|
| Bot #1 | `TELEGRAM_BOT_TOKEN` | Thông báo user (hạt gạo, đổi thưởng được duyệt) |
| Bot #2 | `ADMIN_TELEGRAM_BOT_TOKEN` | Cảnh báo admin (lỗi, user mới, sự cố) |
| Bot #3 | `CONVERTER_BOT_TOKEN` | Chuyển đổi link Shopee/TikTok/Lazada → affiliate + hiển thị link Vun Vén |
| Bot #4 | `PRICE_BOT_TOKEN` | Tra cứu lịch sử giá sản phẩm |
| Bot #5 | `VIDEO_BOT_TOKEN` | Tải video Shopee & TikTok (không watermark) |

---

## 📖 Documentation

| File | Mô tả |
|------|-------|
| [.github/copilot-instructions.md](.github/copilot-instructions.md) | AI agent context (đọc trước) |
| [docs/HAT_GAO_SYSTEM.md](docs/HAT_GAO_SYSTEM.md) | Hệ thống hạt gạo chi tiết |
| [docs/CHATBOT_FLOW.md](docs/CHATBOT_FLOW.md) | Luồng chatbot |
| [docs/R2_SETUP_GUIDE.md](docs/R2_SETUP_GUIDE.md) | Cloudflare R2 setup |
| [docs/BACKUP_GUIDE.md](docs/BACKUP_GUIDE.md) | Backup & restore chi tiết |
| [ADMIN_GUIDE.md](ADMIN_GUIDE.md) | Hướng dẫn admin |
| [CHANGELOG.md](CHANGELOG.md) | Lịch sử thay đổi |

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
