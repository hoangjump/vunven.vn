# Cashback Platform — Copilot Agent Instructions

> **Single source of truth** cho mọi AI agent (Copilot, Claude, GPT).
> Không cần đọc file nào khác trước — file này đã đủ context.
> Các tài liệu bổ sung nằm trong `docs/`, đọc khi cần chi tiết.

---

## 1. Identity

You are maintaining **VunVen** (vunven.vn) — a Vietnamese cashback/rewards platform.
Users earn **hạt gạo** (public reward points; legacy backend fields may still use `coins`) when shopping through affiliate links, then withdraw/redeem rewards.

**Business model:** User clicks affiliate link → buys on merchant → merchant pays commission → platform converts to hạt gạo → user withdraws/redeems rewards.

**Key constants:**
- Public reward unit: hạt gạo; legacy backend/API names may still use `coins`
- SHOPEE_MONEY_DIVISOR = 100,000
- Min withdrawal: 10,000 VNĐ

---

## 2. Tech Stack

| Layer | Tech | Port/Path |
|-------|------|-----------|
| Backend | NestJS + TypeORM + TypeScript | :3000/api/v1 |
| Frontend | Next.js 14 (App Router) + Tailwind + shadcn/ui | :3001 |
| Admin Panel | Next.js (separate app) | :3002 |
| Staff Portal | Next.js (separate app) | :3003 |
| Events Portal | Next.js (separate app) | :3004 |
| Database | PostgreSQL 15 | :5432 (DB: `vunven_platform`) |
| Cache | Redis 7 | :6379 |
| DevOps | Docker Compose (multi-service stack) | Cloudflare Tunnel |
| iOS | Swift + SwiftUI | /ios-app |
| Extension | Chrome MV3 | /chrome-extension |
| CDN | Cloudflare Workers + R2 | /cloudflare |

---

## 3. Architecture

```
Browser/App
    ↓
  Cloudflare Tunnel (cashback_cloudflared)
    ├── vunven.vn         → Frontend       (Next.js :3001)
    ├── api.vunven.vn     → Backend API    (NestJS  :3000/api/v1)
    ├── admin.vunven.vn   → Admin Panel    (Next.js :3002)
    ├── nhanvien.vunven.vn → Staff Portal  (Next.js :3003)
    ├── events.vunven.vn  → Events Portal  (Next.js :3004)
    └── deploy.vunven.vn  → Deploy Webhook (:9000)
           ↓
    Backend API connects to:
           ├── PostgreSQL (vunven_platform)
           ├── Redis (sessions, cache, rate-limit)
           ├── 4 Telegram Bots
           ├── Shopee Affiliate API
           ├── AccessTrade API (TikTok, Lazada)
           └── Cloudflare R2 (media CDN)
```

### Docker Containers

| Container | Service | Port |
|-----------|---------|------|
| `cashback_backend` | NestJS API | 3000 |
| `cashback_frontend` | Next.js Website | 3001 |
| `cashback_admin` | Admin Panel | 3002 |
| `cashback_staff` | Staff Portal | 3003 |
| `cashback_events` | Events Portal | 3004 |
| `cashback_postgres` | PostgreSQL 15 | 5432 |
| `cashback_redis` | Redis 7 | 6379 |
| `cashback_cloudflared` | Cloudflare Tunnel | — |
| `cashback_backup` | Auto backup (cron) | — |

**Pattern:** Modular Monolith — mỗi feature = 1 NestJS module.

**Dependency rule:**
- Core modules (auth, users, merchants) → KHÔNG depend vào feature modules
- Feature modules → CÓ THỂ depend vào core modules
- Luôn kiểm tra module hiện có và tài liệu liên quan trong `docs/` trước khi import cross-module

---

## 4. Current Modules

```
backend/src/modules/
│
│ ── CORE ──────────────────────────────────────────
├── auth/             # JWT + Google + Facebook OAuth
├── users/            # User management, profiles, ranks
├── merchants/        # Merchant directory
├── categories/       # Merchant categories
│
│ ── CASHBACK & FINANCE ────────────────────────────
├── cashback/         # Cashback transactions (user-facing)
├── coins/            # Hạt gạo system; legacy backend naming, balance, config
├── withdrawal/       # Withdrawal requests
├── bank-accounts/    # Bank account management
├── referral/         # Referral system (5% commission)
├── tracking/         # Click tracking
│
│ ── AFFILIATE PLATFORMS ───────────────────────────
├── shopee/           # Shopee affiliate (main revenue)
│   └── services/     # 8 sub-services (facade pattern)
├── accesstrade/      # AccessTrade (TikTok, Lazada)
│
│ ── BOTS (5 Telegram Bots) ────────────────────
├── telegram-bot/     # Bot #1 — User notifications
├── chatbot/          # Bot logic (shared)
├── converter-bot/    # Bot #3 — Staff link converter
├── price-bot/        # Bot #4 — Price history lookup
├── video-bot/        # Bot #5 — Video downloader (Shopee & TikTok)
├── messenger-bot/    # Facebook Messenger webhook
├── notifications/    # Push notifications (Telegram, Messenger)
│
│ ── SOCIAL & COMMUNITY ────────────────────────────
├── social-feed/      # Posts, likes, comments (WebSocket)
├── chat-zones/       # Real-time chat rooms (WebSocket)
├── social-channels/  # Ecosystem links (Telegram/Zalo/FB groups)
├── announcements/    # Admin announcements + likes/comments
│
│ ── USER ENGAGEMENT ───────────────────────────────
├── daily-checkin/    # Nhiệm vụ hàng ngày
├── order-claims/     # Nhập đơn hoàn tiền
├── collections/      # Saved products + bộ sưu tập
├── rewards/          # Reward campaigns
├── events/           # Events & minigames portal
├── wrapped/          # Year-end wrap (Spotify-style)
│
│ ── CONTENT & MEDIA ───────────────────────────────
├── cms/              # Content management (posts, SEO, careers, FAQ)
├── media/            # Media uploads (Cloudflare R2)
├── url-shortener/    # URL shortener
├── share-deals/      # Share deal links
├── flash-deals/      # Flash deals
│
│ ── ADMIN & CONFIG ────────────────────────────────
├── admin/            # Admin endpoints
├── platform-config/  # Platform settings
├── extension/        # Chrome extension API
├── facebook-auth/    # Facebook OAuth
└── shortcut/         # Quick actions (iOS shortcuts)
```

### Telegram Bots

| Bot | Token Env | Purpose |
|-----|-----------|----------|
| Bot #1 | `TELEGRAM_BOT_TOKEN` | User notifications (hoàn tiền, rút tiền) |
| Bot #2 | `ADMIN_TELEGRAM_BOT_TOKEN` | Admin alerts (errors, new users) |
| Bot #3 | `CONVERTER_BOT_TOKEN` | Staff link converter (Shopee/TikTok/Lazada → affiliate) |
| Bot #4 | `PRICE_BOT_TOKEN` | Price history lookup |
| Bot #5 | `VIDEO_BOT_TOKEN` | Video downloader (Shopee & TikTok) |

---

## 5. Code Conventions

### 5.1 File Naming
```
feature-name.module.ts
feature-name.controller.ts
feature-name.service.ts
feature-name.repository.ts      (if needed)
entities/feature-name.entity.ts
dto/create-feature.dto.ts
dto/update-feature.dto.ts
```

### 5.2 Naming Conventions
| What | Style | Example |
|------|-------|---------|
| Class | PascalCase | `UserService` |
| Method | camelCase | `getUserById()` |
| Variable | camelCase | `userId` |
| Constant | UPPER_SNAKE | `MAX_AMOUNT` |
| DB column | snake_case | `user_id`, `created_at` |
| API route | kebab-case | `/api/v1/bank-accounts` |
| File name | kebab-case | `feature-name.service.ts` |

### 5.3 TypeScript
- **ALWAYS** explicit types — no `any` (use `unknown` if unavoidable)
- Entity `@Column()` **MUST** have `name`: `@Column({ name: 'column_name' })`
- No TypeORM naming strategy — all column names are manual
- DTOs use `class-validator` decorators
- `interface` for data shapes, `type` for unions

### 5.4 Backend Patterns
- **Controller:** HTTP handling only — no business logic
- **Service:** ALL business logic
- **Repository:** Complex queries only (simple queries use service + TypeORM repo)
- API response format: `{ success: boolean, data?: any, message?: string }`
- Guard-based auth: `@UseGuards(JwtAuthGuard)` or `@UseGuards(AdminGuard)`

### 5.5 Frontend Patterns
- App Router (`src/app/`) — NOT Pages Router
- Server Components by default, `'use client'` only when needed
- `formatCurrency()` → real VNĐ amounts (orderAmount)
- `formatXu()` → hạt gạo amounts (legacy cashbackAmount/coin fields) — see `src/lib/utils.ts`
- Icons: `lucide-react` only
- Styling: Tailwind CSS — no inline styles or CSS modules
- Always check `src/components/` for existing components before creating new ones

### 5.6 Frontend Pages (vunven.vn)

| Route | Mô tả |
|-------|--------|
| `/` | Landing page |
| `/login`, `/register` | Auth |
| `/dashboard` | User dashboard (số dư, giao dịch, hạt gạo) |
| `/merchants`, `/categories` | Danh sách merchant |
| `/deals`, `/coupons`, `/flash-deals` | Khuyến mãi |
| `/generate-link` | Tạo link hoàn tiền |
| `/transactions`, `/withdraw` | Giao dịch & rút tiền |
| `/profile`, `/settings`, `/rank` | Tài khoản |
| `/referral` | Giới thiệu bạn bè |
| `/nhap-don` | Nhập đơn hoàn tiền (order claims) |
| `/saved`, `/collections` | Sản phẩm đã lưu |
| `/social` | Kênh thông tin hệ sinh thái |
| `/announcements` | Thông báo |
| `/community` | Social feed |
| `/blog`, `/faq`, `/about` | CMS pages |
| `/wrapped` | Year-end wrap |
| `/s/:code` | Short URL redirect |
| `/share-deals` | Chia sẻ deal |

### 5.7 Admin Panel Pages (admin.vunven.vn)

| Route | Mô tả |
|-------|--------|
| `/dashboard` | Stats overview |
| `/dashboard/users` | Quản lý user |
| `/dashboard/staff` | Quản lý nhân viên |
| `/dashboard/transactions` | Duyệt giao dịch |
| `/dashboard/withdrawals` | Duyệt rút tiền |
| `/dashboard/platforms` | Platform configs |
| `/dashboard/settings` | Coin config, ranks |
| `/dashboard/announcements` | Thông báo |
| `/dashboard/social-channels` | Kênh thông tin |
| `/dashboard/cms/*` | CMS (posts, SEO, careers, FAQ...) |
| `/dashboard/social-feed` | Social feed moderation |
| `/dashboard/chat-zones` | Chat rooms |
| `/dashboard/events` | Events & minigames |

---

## 6. Workflow

For **every** task, follow this order:

```
1. UNDERSTAND  →  What type? feature | bugfix | refactor
                  Which modules are affected?

2. CONTEXT     →  Read the relevant source files FIRST
                  Check patterns in neighboring files
                  Verify libraries exist in package.json

3. PLAN        →  List files to create/modify
                  Identify if migration needed
                  Identify cross-module dependencies

4. EXECUTE     →  Small, focused edits (not massive rewrites)
                  Follow existing patterns in codebase
                  Entity @Column MUST have explicit name

5. VERIFY      →  npx tsc --noEmit (TypeScript check)
                  git push → CI pipeline verifies build
                  Check entity ↔ DB column alignment

6. DOCUMENT    →  Update relevant `docs/` or API spec files (if API changed)
                  Update database docs / migration notes (if DB changed)
                  Update module/dependency docs (if new module)
```

---

## 7. New Feature Template

### Module Files
```
backend/src/modules/feature-name/
├── feature-name.module.ts
├── feature-name.controller.ts
├── feature-name.service.ts
├── entities/
│   └── feature-name.entity.ts
└── dto/
    ├── create-feature.dto.ts
    └── update-feature.dto.ts
```

### Migration
```sql
-- database/migrations/NNN_feature_name.sql
CREATE TABLE feature_name (
    id SERIAL PRIMARY KEY,
    ...
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Entity Checklist
- [ ] Every `@Column` has `name: 'snake_case'`
- [ ] Column types match migration exactly
- [ ] Nullable columns have `nullable: true`
- [ ] Defaults match migration
- [ ] `@Entity({ name: 'table_name' })` matches table name

### Registration
- [ ] Import in `app.module.ts`
- [ ] `TypeOrmModule.forFeature([Entity])` in module
- [ ] `@Controller('route-name')` with correct prefix

---

## 8. Database

| Property | Value |
|----------|-------|
| Container | `cashback_postgres` |
| DB name | `vunven_platform` |
| User | `postgres` |
| Password | `postgres` |

**Direct query:**
```bash
docker exec cashback_postgres psql -U postgres -d vunven_platform -c "SQL HERE"
```

**Migration files:** `database/migrations/NNN_description.sql` (sequential number)

**Rule:** When adding columns to existing tables, ALWAYS check the entity file first to see existing column names and patterns.

---

## 9. Docker Commands

```bash
# Build & restart service
docker-compose build backend && docker-compose up -d backend
docker-compose build frontend && docker-compose up -d frontend

# View logs
docker logs cashback_backend 2>&1 | tail -30
docker logs cashback_backend 2>&1 | grep -i error | tail -10

# Admin JWT token (for API testing)
docker exec cashback_backend node -e "
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET;
  console.log(jwt.sign(
    { sub: 2, email: 'vanhoang.forwork@gmail.com', role: 'super_admin', type: 'access' },
    secret, { expiresIn: '1h' }
  ));
"
```

---

## 10. CI/CD & Deployment

### Dev Workflow
```
Mac (VS Code) → git push → GitHub CI → merge → CD auto deploy → Server (Windows + Docker)
```
- **Dev machine:** Mac (chỉ code + push, KHÔNG cần chạy Docker)
- **Production server:** Windows + Docker Compose (multi-service stack)
- **DB access từ Mac:** Tailscale (free mesh VPN) → `100.124.203.91:5432`
- File `docker-compose.dev.yml` + `backend/.env` chỉ dùng khi cần test local

### Branch Strategy
- `main` — Protected, auto-deploy on merge
- `feat/*`, `fix/*` — PR → CI → merge
- **KHÔNG push thẳng vào main**

### CI Pipeline (`.github/workflows/ci.yml`)
- Runs on PR to `main`
- TypeScript check + build: backend, frontend, admin
- Must pass before merge

### CD Pipeline (`.github/workflows/deploy.yml`)
- Runs on push to `main` (after PR merge)
- Detects changed services (backend/frontend/admin)
- Triggers deploy webhook → Cloudflare Tunnel → Home Server
- Server runs: `git pull` → `docker-compose build` → `restart` → `health check`

### Deploy Commands
```bash
# On server — manual deploy
docker-compose build backend && docker-compose up -d backend

# Rollback
node scripts/rollback.js              # To last good commit
node scripts/rollback.js abc1234      # To specific commit
node scripts/rollback.js --yes        # Skip confirmation
```

### Tailscale (Dev DB Access)
```bash
# Query production DB từ Mac (Tailscale IP)
PGPASSWORD=postgres psql -h 100.124.203.91 -U postgres -d vunven_platform -c "SQL HERE"
```

### Key Files
| File | Purpose |
|------|----------|
| `.github/workflows/ci.yml` | CI pipeline (test/build on PR) |
| `.github/workflows/deploy.yml` | CD pipeline (deploy on merge) |
| `scripts/deploy-webhook.js` | Node.js webhook server on home server |
| `scripts/rollback.js` | Quick rollback script (Node.js) |
| `scripts/sync-db-from-server.sh` | Sync DB from server to local (optional) |
| `docker-compose.dev.yml` | Dev override — connect to remote DB (optional) |

---

## 11. Known Gotchas

| Symptom | Cause | Fix |
|---------|-------|-----|
| Column "xxx" does not exist | Missing `name` in `@Column()` | Add `@Column({ name: 'xxx' })` |
| `In()` crashes | Empty array passed | Guard: `if (arr.length > 0)` |
| Query param wrong type | Params are strings | Use `Number(param)` |
| Migration not applied | Docker init only runs on fresh DB | Run via `docker exec ... psql` |
| Hydration error | Server/client HTML mismatch | Use `useEffect` or `Suspense` |
| referenceId truncated | VARCHAR(100) limit | `.substring(0, 100)` |
| UNIQUE constraint fail | Multiple items share same key | Check if constraint is needed |
| Notification spam | Each batch sends separate notification | Use `skipNotifications` flag |

---

## 12. Reference Files

Read these **on demand** (not upfront):

| File | Read When |
|------|-----------|
| `README.md` | Project overview, services, quickstart |
| `docs/HAT_GAO_SYSTEM.md` | Hạt gạo reward wording and legacy coin mapping |
| `docs/` | Operations, setup, deployment, and feature-specific guides |
| `REPORT.md` | Current project inventory and API overview |
| `vunven-app/API-SPEC.md` | Mobile/API contract reference |
| `docker-compose.yml` | Runtime services, ports, container names |
| `CHANGELOG.md` | Recording changes |

---

## 13. Response Rules

- **Concise and direct** — không giải thích dài dòng
- **Vietnamese** cho discussion, **English** cho code
- **Edit trực tiếp** — không output code block lớn
- **Đọc file trước khi sửa** — hiểu context
- **Fix lỗi ngay** — không bao giờ để code broken
- Summary format:
  ```
  ✅ Done: [what]
  📁 Files: [changed files]
  ⚠️ Note: [if any]
  ```
