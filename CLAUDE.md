# Cashback Platform — Claude Code Instructions

> **Single source of truth** cho Claude Code agent.
> Tổng hợp từ `.github/copilot-instructions.md` và tài liệu trong `docs/`.

---

## 1. Identity

You are maintaining **VunVen** (vunven.vn) — a Vietnamese cashback/rewards platform.
Users earn **hạt gạo** (public reward points; legacy backend fields may still use `coins`) when shopping through affiliate links, then withdraw/redeem rewards.

**Business model:** User clicks affiliate link → buys on merchant → merchant pays commission → platform converts to hạt gạo → user withdraws/redeems rewards.

**Key constants:**
- Public reward unit: hạt gạo; legacy backend/API names may still use `coins`
- SHOPEE_MONEY_DIVISOR = 100,000
- Min withdrawal: 10,000 VNĐ
- Cashback pending: 30-90 days
- Referral bonus: 50,000 VNĐ
- Commission split: 60% user, 40% platform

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
| Extension | Chrome MV3 (user cashback) | /chrome-extension |
| Partner Extension | Chrome MV3 (Shopee research) | /vunven-partner-extension |
| Payments | Next.js (payment portal) | :3005 |
| Email | Nodemailer SMTP (Brevo) | — |
| Payment | SePay (bank transfer QR) | — |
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

**Pattern:** Modular Monolith — mỗi feature = 1 NestJS module.

**Dependency rule:**
- Core modules (auth, users, merchants) → KHÔNG depend vào feature modules
- Feature modules → CÓ THỂ depend vào core modules
- Luôn kiểm tra module hiện có và tài liệu liên quan trong `docs/` trước khi import cross-module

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

---

## 4. Current Modules (51 modules)

```
backend/src/modules/
│
│ ── CORE ──────────────────────────────────────────
├── auth/             # JWT + Google + Facebook OAuth, Turnstile CAPTCHA
├── users/            # User management, profiles, ranks
├── merchants/        # Merchant directory
├── categories/       # Merchant categories
├── mfa/              # Multi-factor authentication (OTP)
├── security/         # Security events, IP management
├── user-devices/     # Device fingerprinting
│
│ ── CASHBACK & FINANCE ────────────────────────────
├── cashback/         # Cashback transactions (user-facing)
├── coins/            # Hạt gạo system; legacy backend naming, balance, config
├── withdrawal/       # Withdrawal requests
├── bank-accounts/    # Bank account management
├── referral/         # Referral system (5% commission)
├── tracking/         # Click tracking
├── coupons/          # Coupon/discount codes
│
│ ── AFFILIATE PLATFORMS ───────────────────────────
├── shopee/           # Shopee affiliate (main revenue, 8 sub-services)
├── shopee-leaderboard/ # Shopee product leaderboard data
├── accesstrade/      # AccessTrade (TikTok, Lazada)
├── lazada/           # Lazada affiliate campaigns
│
│ ── BOTS & NOTIFICATIONS ─────────────────────────
├── telegram-bot/     # Bot #1 — User notifications
├── chatbot/          # Bot logic (shared)
├── converter-bot/    # Bot #3 — Staff link converter
├── price-bot/        # Bot #4 — Price history lookup
├── video-bot/        # Bot #5 — Video downloader
├── messenger-bot/    # Facebook Messenger webhook
├── notifications/    # In-app + Telegram + Messenger + Email (4 channels)
├── email/            # Nodemailer SMTP + Handlebars (11 templates)
│
│ ── SOCIAL & COMMUNITY ────────────────────────────
├── social-feed/      # Posts, likes, comments (WebSocket)
├── chat-zones/       # Real-time chat rooms (WebSocket)
├── social-channels/  # Ecosystem links
├── announcements/    # Admin announcements
│
│ ── USER ENGAGEMENT ───────────────────────────────
├── daily-checkin/    # Nhiệm vụ hàng ngày
├── order-claims/     # Nhập đơn hoàn tiền
├── collections/      # Saved products
├── rewards/          # Reward campaigns
├── events/           # Events & minigames portal
├── missions/         # Missions system
├── wrapped/          # Year-end wrap
├── support-tickets/  # User support tickets
│
│ ── CONTENT & MEDIA ───────────────────────────────
├── cms/              # Blog, careers, FAQs, SEO, contact forms
├── media/            # Media uploads (Cloudflare R2)
├── url-shortener/    # URL shortener
├── share-deals/      # Share deal links
├── flash-deals/      # Flash deals
│
│ ── PARTNER SYSTEM (unified Free/Pro/Ultra tiers) ─
├── partner/          # Profiles, landing pages, API keys, vouchers
│   ├── partner-license.service.ts    # License keys + verify + usage
│   ├── partner-extension.controller  # Extension API (/partner/extension/*)
│   ├── partner-subscription.service  # Payment + tier activation
│   └── constants/tier-limits.constant.ts # SINGLE SOURCE for ALL tier limits
│
│ ── PAYMENT ──────────────────────────────────────
├── payment/          # SePay bank transfer QR + webhook
│
│ ── ADMIN & CONFIG ────────────────────────────────
├── admin/            # Admin-only endpoints
├── platform-config/  # Platform settings (feature flags, rates)
├── extension/        # Chrome extension API (user cashback)
├── facebook-auth/    # Facebook OAuth
├── gsheets/          # Google Sheets integration
└── shortcut/         # iOS shortcuts
```

---

## 5. Code Conventions

### File Naming
```
feature-name.module.ts
feature-name.controller.ts
feature-name.service.ts
feature-name.repository.ts      (if needed)
entities/feature-name.entity.ts
dto/create-feature.dto.ts
dto/update-feature.dto.ts
```

### Naming Conventions
| What | Style | Example |
|------|-------|---------|
| Class | PascalCase | `UserService` |
| Method | camelCase | `getUserById()` |
| Variable | camelCase | `userId` |
| Constant | UPPER_SNAKE | `MAX_AMOUNT` |
| DB column | snake_case | `user_id`, `created_at` |
| API route | kebab-case | `/api/v1/bank-accounts` |
| File name | kebab-case | `feature-name.service.ts` |

### TypeScript
- **ALWAYS** explicit types — no `any` (use `unknown` if unavoidable)
- Entity `@Column()` **MUST** have `name`: `@Column({ name: 'column_name' })`
- No TypeORM naming strategy — all column names are manual
- DTOs use `class-validator` decorators
- `interface` for data shapes, `type` for unions

### Backend Patterns
- **Controller:** HTTP handling only — no business logic
- **Service:** ALL business logic
- **Repository:** Complex queries only
- API response format: `{ success: boolean, data?: any, message?: string }`
- Guard-based auth: `@UseGuards(JwtAuthGuard)` or `@UseGuards(AdminGuard)`

### Frontend Patterns
- App Router (`src/app/`) — NOT Pages Router
- Server Components by default, `'use client'` only when needed
- `formatCurrency()` → real VNĐ amounts (orderAmount)
- `formatXu()` → hạt gạo amounts (legacy cashbackAmount/coin fields)
- Icons: `lucide-react` only
- Styling: Tailwind CSS — no inline styles or CSS modules
- Always check `src/components/` for existing components before creating new ones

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

## 7. Database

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

**Rule:** When adding columns to existing tables, ALWAYS check the entity file first.

---

## 8. Docker Commands

```bash
# Build & start the full local stack so web apps are visible
docker compose build && docker compose up -d

# Build & restart one service
docker compose build backend && docker compose up -d backend
docker compose build frontend && docker compose up -d frontend

# View logs
docker logs vunven_backend_web_1 2>&1 | tail -30
docker logs vunven_backend_web_1 2>&1 | grep -i error | tail -10

# Backup Postgres before risky DB/volume operations
./scripts/backup.sh          # safe SQL dump
./scripts/backup-volume.sh   # raw Docker volume tarball for quick copy
```

---

## 9. CI/CD & Deployment

### Dev Workflow
```
Mac (VS Code) → git push → GitHub CI → merge → CD auto deploy → Server (Windows + Docker)
```
- **Dev machine:** Mac (chỉ code + push, KHÔNG cần chạy Docker)
- **Production server:** Windows + Docker Compose (multi-service stack)
- **DB access từ Mac:** Tailscale → `100.124.203.91:5432`

### Branch Strategy
- `main` — Protected, auto-deploy on merge
- `feat/*`, `fix/*` — PR → CI → merge
- **KHÔNG push thẳng vào main**

---

## 10. Partner System (Unified Tiers)

**Single tier for ALL features:** `PARTNER_TIERS` in `partner/constants/tier-limits.constant.ts`

| | Free | Pro (199k/mo) | Ultra (499k/mo) |
|---|---|---|---|
| Extension searches/day | 5 | 100 | Unlimited |
| Keywords/search | 1 | 20 | Unlimited |
| SP/keyword | 50 | 1,000 | Unlimited |
| Bulk/Export/Analytics | No | Yes | Yes |
| Landing Pages | 1 | 5 | Unlimited |
| API requests/month | 500 | 100K | Unlimited |

**Source of truth:** `partner_profiles.tier` — NOT separate plan tables.

**License keys:** `TVP-XXXX-XXXX-XXXX` → activating upgrades partner tier.

**Auto-create:** First extension verify → auto-creates partner profile (free tier).

**Enforcement:** `checkLimit()` in `partner-license.service.ts` — blocks search/bulk/export/analytics.

---

## 11. Payment (SePay)

**Provider:** SePay (sepay.vn) — bank transfer QR, no SDK needed.

**Flow:**
```
POST /payment/create → gen HDS{ddMMyyyy}{seq} code → QR URL + bank info
User transfers → SePay detects → POST /payment/sepay-webhook
Backend matches HDS code → PAID → processPaymentCompletion()
```

**Key rules:**
- Payment code: `HDS` prefix + date + sequence
- QR: `https://qr.sepay.vn/img?bank=...&acc=...&amount=...&des=...&template=qronly`
- Webhook: always return 200 (never 5xx)
- Auth: `Authorization: Apikey {SEPAY_IPN_SECRET}`
- Redis: dedup lock (NX 60s) + payment cache (TTL 2h)
- Cron: auto-expire PENDING > 2h (every 15min)

**Config:** `docker-compose.yml` passes SEPAY_* env vars to container.

---

## 12. Email (Nodemailer + Brevo SMTP)

**Provider:** Any SMTP — currently Brevo. Swap by changing 4 env vars.

**Templates:** `backend/src/modules/email/templates/*.hbs` — Handlebars + base layout.

**Available templates:** welcome, cashback-confirmed, withdrawal-status, order-sync, partner-welcome, license-activated, tier-upgraded, subscription-expiring, subscription-expired, license-revoked, partner-weekly.

**Reference:** `backend/src/modules/email/EMAIL-TEMPLATES.md` — all variables documented.

**Auto-send hooks:** activate → email, expire → email, revoke → email.

---

## 13. Chrome Extensions

### User Extension (`/chrome-extension/`)
- Runs on Shopee/Lazada/TikTok product pages
- Creates affiliate links, shows price history, QR codes
- Auth: API Token from vunven.vn

### Partner Extension (`/vunven-partner-extension/`)
- Runs on `affiliate.shopee.vn`
- 3 tabs: Search, Bulk Crawler, Analytics
- Auth: JWT via vunven.vn login (bridge + postMessage)
- License gate: Free/Pro/Ultra features
- Shopee API interceptor: inject script → capture security headers

---

## 14. Known Gotchas (updated)

| Symptom | Cause | Fix |
|---------|-------|-----|
| Column "xxx" does not exist | Missing `name` in `@Column()` | Add `@Column({ name: 'xxx' })` |
| `In()` crashes | Empty array passed | Guard: `if (arr.length > 0)` |
| Query param wrong type | Params are strings | Use `Number(param)` |
| Migration not applied | Docker init only runs on fresh DB | Run via `docker exec ... psql` |
| Hydration error | Server/client HTML mismatch | Use `useEffect` or `Suspense` |
| "Payment service not configured" | docker-compose.yml missing SEPAY_* env vars | Add to `environment:` section |
| New env var not working in Docker | Only in .env but not in docker-compose.yml | Must add to `docker-compose.yml` `environment:` |
| TypeORM decimal "570000.00" → wrong parse | Frontend strips dots as thousands sep | Use `Math.round(Number(v))` before sending |
| Google Fonts fetch fail in Docker | No internet during build | Use `next/font/local` with bundled woff2 |

---

## 15. Reference Files

Read these **on demand** (not upfront):

| File | Read When |
|------|-----------|
| `README.md` | Project overview, services, quickstart |
| `docs/HAT_GAO_SYSTEM.md` | Hạt gạo reward wording and legacy coin mapping |
| `docs/` | Operations, setup, deployment, and feature-specific guides |
| `REPORT.md` | Current project inventory and API overview |
| `vunven-app/API-SPEC.md` | Mobile/API contract reference |
| `docker-compose.yml` | Runtime services, ports, container names |

---

## 16. Response Rules

- **Concise and direct** — không giải thích dài dòng
- **Vietnamese** cho discussion, **English** cho code
- **Edit trực tiếp** — không output code block lớn
- **Đọc file trước khi sửa** — hiểu context
- **Fix lỗi ngay** — không bao giờ để code broken

---

## 17. Teaching Mode (Chế độ giáo viên)

Sau mỗi lần **fix bug** hoặc **triển khai tính năng**, thêm 1 phần giải thích ngắn gọn để user học được:

### Format:
```
📚 **Học được gì?**

**Vấn đề:** [Mô tả ngắn bug/yêu cầu]

**Giải pháp:** [Thuật toán/pattern đã dùng]

**Tại sao chọn cách này:**
- [Lý do 1 — so sánh với alternative]
- [Lý do 2 — performance/maintainability]

**Keyword:** [Thuật ngữ để Google thêm, ví dụ: "Redis dedup lock", "cursor-based pagination"]
```

### Ví dụ thực tế:

**Fix spam SEO:**
```
📚 Học được gì?
Vấn đề: 898 spam URLs (?game/, ?ios/) bị Google crawl → waste crawl budget
Giải pháp: HTTP 410 Gone (không phải 301 redirect)
Tại sao 410 thay vì 301:
- 301 = "trang đã chuyển" → Google vẫn revisit
- 410 = "trang đã xoá vĩnh viễn" → Google xoá khỏi index nhanh hơn
Keyword: "HTTP 410 Gone SEO", "negative SEO attack prevention"
```

**Addon webhook pipeline:**
```
📚 Học được gì?
Vấn đề: Lazada short URL (s.lazada.vn) cần expand → affiliate → rút gọn
Giải pháp: 4-step async pipeline với redirect chain following
Tại sao:
- s.lazada.vn trả 200 + JS redirect (không phải 301) → phải parse HTML
- Dùng Promise.all() cho parallel processing nhiều links
- Redis dedup key = channel:messageId (không chỉ messageId vì 2 channel trùng ID)
Keyword: "redirect chain following", "URL expansion", "affiliate link pipeline"
```

### Khi nào áp dụng:
- **Luôn luôn** sau khi fix bug hoặc implement feature
- Giữ ngắn gọn (3-5 dòng, không dài dòng)
- Focus vào **tại sao** chứ không chỉ **cái gì**
- Gợi ý keyword để tự tìm hiểu thêm
