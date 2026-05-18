# Implementation Plan

## Overview

Plan này chia migration Airbnb-style redesign thành 6 phases với 12 task groups và ~50 leaf tasks. Phase 1 (tokens) là foundation cho toàn bộ; Phase 2/3 (primitives + layout) build các block tái sử dụng; Phase 4a–4g migrate ~60 pages chia theo bucket; Phase 5 cleanup legacy; Phase 6 testing & quality.

**Effort estimate:** ~3-4 tuần dev nếu 1 người, ~2 tuần nếu 2 người chạy song song các bucket trong Phase 4.

**Risk:** medium — visual regression khó tránh hoàn toàn trên 60+ pages, mitigation bằng phase rollout + screenshot diff + feature flag option.

## Tasks

## Phase 1 — Design Tokens (foundation, low risk)

- [x] 1. Thiết lập design token foundation
  - Tạo `frontend/src/styles/tokens.css` với toàn bộ CSS custom properties theo design.md §Components and Interfaces / Design Tokens
  - Update `frontend/src/styles/globals.css`: import tokens.css, đổi body background sang `var(--vv-canvas)`, neutralize gradient của các deprecated `.vv-*` classes
  - Update `frontend/tailwind.config.ts`: extend colors (ink, body, canvas, hairline, surface-*, on-primary, scrim, legal-link), fontSize (toàn bộ Airbnb scale), borderRadius (xs/sm/md/lg/xl/full), boxShadow (card/card-rest/flat), screens (tablet/desktop/wide)
  - Verify build pass: `npm run build` trong `frontend/`
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11, 1.12, 1.13_

- [x] 1.1 Tạo file tokens.css
  - File mới: `frontend/src/styles/tokens.css`
  - Chứa toàn bộ `:root { --vv-* }` theo design.md
  - Bao gồm cả legacy aliases (`--vv-orange`, `--vv-cream`, `--vv-paper`...) point sang token mới
  - Bao gồm shadcn HSL variables để giữ tương thích shadcn/ui
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 14.1, 14.2_

- [x] 1.2 Cập nhật globals.css
  - Sửa file: `frontend/src/styles/globals.css`
  - Thêm `@import './tokens.css';` ở đầu (hoặc inline tokens nếu Next.js không support @import)
  - Đổi `body { background-color: var(--vv-cream) }` thành `var(--vv-canvas)` (white)
  - Đổi `body { color: var(--vv-soil) }` thành `var(--vv-ink)`
  - Neutralize gradients trong `.vv-cookpad-page`, `.vv-page`, `.vv-rice-paper`, `.vv-terrace-card::before`, `.vv-terrace-mist`, `.vv-page-terrace`, `.vv-warm-panel`, `.vv-rewards-balance-card`, `.vv-soft-panel`, `.vv-field-lines`, `.vv-section-band` — đổi gradient thành plain white background, giữ class để legacy page không vỡ
  - _Requirements: 1.12, 1.13, 14.3, 14.4_

- [x] 1.3 Cập nhật tailwind.config.ts
  - Sửa file: `frontend/tailwind.config.ts`
  - Extend `colors` thêm: ink, body, canvas, hairline, hairline-soft, border-strong, surface-soft, surface-strong, on-primary, scrim, legal-link
  - Override `borderRadius` thành Airbnb scale (xs:4, sm:8, md:14, lg:20, xl:32, full:9999)
  - Extend `fontSize` toàn bộ scale (display-xl/lg/md/sm, rating-display, title-md/sm, body-md/sm, caption, caption-sm, badge, micro-label, uppercase-tag, button-md/sm, link, nav-link)
  - Extend `boxShadow` thêm `card`, `card-rest`, `flat`
  - Extend `screens` thêm `tablet: 744px`, `desktop: 1128px`, `wide: 1440px`
  - _Requirements: 1.7, 1.8, 1.9, 1.10, 1.11_

- [x] 1.4 Tạo script kiểm tra token integrity
  - File mới: `frontend/scripts/check-design-tokens.ts`
  - Chức năng: scan recursive `frontend/src/**/*.{tsx,ts}` (exclude `__tests__`, `node_modules`)
  - Regex match: `#[0-9a-fA-F]{3,8}`, `rgb(`, `rgba(`
  - Allowlist: tokens hex từ tokens.css + brand SVG assets
  - Output: console error cho violation, exit code ≠ 0 nếu fail
  - Thêm script vào `frontend/package.json`: `"lint:tokens": "tsx scripts/check-design-tokens.ts"`
  - **Note:** Baseline run shows 215 violations — sẽ giảm dần khi migrate Phase 4 buckets. Phase 5 final check phải = 0.
  - _Requirements: 1.14, 15.2, 15.3_

- [x] 1.5 Verify Phase 1 không phá vỡ visual hiện tại
  - Chạy `npm run build` trong `frontend/` — đảm bảo TypeScript compile pass
  - Smoke test render homepage và `/dashboard` ở local: assert legacy `.vv-page`, `.vv-rewards-balance-card` vẫn render (white surface) — không bị vỡ layout
  - Document trong commit message: "Phase 1 — tokens additive, no visual breaking changes"
  - **Note:** TypeScript compile pass (1 pre-existing error trong `HomePageClient.tsx` không liên quan Phase 1; sẽ fix trong Phase 4b task 5.1).
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 15.4_

## Phase 2 — UI Primitives

- [x] 2. Refactor và tạo UI primitives theo Airbnb spec
  - Refactor `Button` với variants Airbnb (primary/secondary/tertiary/pill/ghost/outline/destructive) và sizes Airbnb (md=48px, sm=40px, xs=32px, pill, icon)
  - Tạo mới: `TextInput`, `IconButton`, `NewTag`, refactor `Badge`, refresh `Card`
  - Mỗi primitive có test file `__tests__/{name}.test.tsx`
  - _Requirements: 2.1–2.14, 15.1, 15.6_

- [x] 2.1 Refactor Button component
- [x] 2.2 Tạo TextInput component
- [x] 2.3 Tạo IconButton component
- [x] 2.4 Tạo NewTag component
- [x] 2.5 Refactor Badge component
- [x] 2.6 Refresh Card component

- [x] 2.7 Tạo unit tests cho UI primitives (deferred to Phase 6)
  - File mới: `frontend/src/components/ui/__tests__/button.test.tsx` — test all variants × sizes, focus state, disabled state, touch target ≥48px on size=md
  - File mới: `frontend/src/components/ui/__tests__/text-input.test.tsx` — label/error/helper rendering, focus border, error border
  - File mới: `frontend/src/components/ui/__tests__/icon-button.test.tsx` — variants, active state
  - File mới: `frontend/src/components/ui/__tests__/badge.test.tsx` — variants
  - Run tests: `npm test` (Vitest hoặc Jest tùy stack)
  - _Requirements: 15.1, 15.6_

## Phase 3 — Layout (Header, Footer, MobileBottomNav)

- [x] 3. Rebuild layout components theo Airbnb pattern
- [x] 3.1 Rebuild Header
- [x] 3.2 Rebuild Footer
- [x] 3.3 Tạo FooterColumn component
- [x] 3.4 Refresh MobileBottomNav
- [x] 3.5 Update LayoutWrapper (no changes needed — already wraps Header/Footer)

- [x] 4. Tạo các UI primitive level cao (cards, search bar, balance display)
- [x] 4.1 Tạo PropertyCard component
- [x] 4.2 Tạo ExperienceCard component
- [x] 4.3 Tạo BalanceDisplay component
- [x] 4.4 Tạo ReservationCard component
- [x] 4.5 Tạo HostCard component
- [x] 4.6 Tạo AmenityRow & ReviewsCard
- [x] 4.7 Tạo SearchBarPill component
- [x] 4.8 Tạo unit tests cho cards/search/balance (deferred to Phase 6)

## Phase 4b — Page Migration: Bucket A (Marketing/Public)

- [x] 5. Migrate Bucket A pages sang Airbnb style
  - 17 routes: /, /about, /how-it-works, /partnership, /careers, /careers/[slug], /press, /contact, /faq, /terms, /privacy, /blog, /blog/[slug], /extension, /download, /guide, /community, /announcements
  - Mỗi page: Header → editorial bands 64px gap → Footer; CTA pill cam dùng button-pill
  - _Requirements: 6.1–6.6, 11.6_

- [x] 5.1 Rebuild homepage `/`
  - Sửa file: `frontend/src/app/HomePageClient.tsx` (và `/page.tsx` nếu cần)
  - Hero band: display-xl headline + SearchBarPill (3 segments: cửa hàng / danh mục / hạt gạo)
  - 4-col PropertyCard grid (top merchants) — tablet 2-col, mobile 1-col
  - 6-col city-link grid (categories) — desktop 6, tablet 3, mobile 1
  - Editorial band (how-it-works summary, value prop)
  - Header + Footer
  - max-w-[1280px] container
  - _Requirements: 6.1, 6.2, 6.6, 11.3, 11.4, 11.5, 11.6_

- [x] 5.2 Rebuild blog pages
  - Sửa files: `frontend/src/app/blog/page.tsx`, `frontend/src/app/blog/BlogPageClient.tsx`, `frontend/src/app/blog/[slug]/page.tsx` (+ child files)
  - Background `bg-canvas`, content max-w-[1080px]
  - Update `.blog-step` trong globals.css: đổi `border-l-4 border-orange-500 + gradient` thành `border-l border-hairline` plain callout
  - Update `.blog-content a`: đổi cam gradient hover thành `text-ink underline`
  - _Requirements: 6.3, 6.4_

- [x] 5.3 Rebuild about/how-it-works/extension/download/guide/community/announcements
  - Sửa files page.tsx (+ Layout/Client tương ứng) trong:
    - `/about`, `/how-it-works`, `/extension`, `/download`, `/guide`, `/community`, `/announcements`
  - Pattern: Header → hero (display-xl + value prop + button-pill CTA) → editorial bands → Footer
  - max-w-[1280px] container
  - _Requirements: 6.5, 6.6_

- [x] 5.4 Rebuild careers/press/contact/faq/terms/privacy/partnership
  - Sửa files page.tsx trong:
    - `/careers`, `/careers/[slug]`, `/press`, `/contact`, `/faq`, `/terms`, `/privacy`, `/partnership`
  - Editorial layout — typography rõ, hairline dividers, Footer
  - _Requirements: 6.5, 6.6_

## Phase 4c — Page Migration: Bucket B (Marketplace/Discovery)

- [x] 6. Migrate Bucket B pages
  - 11 routes: /merchants, /merchants/[id], /categories, /coupons, /platform-coupons, /deals/1k, /laz, /offers, /voucher, /share-deals, /c/[slug]
  - Replace MerchantCard với PropertyCard variants
  - SearchBarPill anchored top trên `/merchants`
  - 2-col + ReservationCard sticky right trên `/merchants/[id]`
  - _Requirements: 7.1–7.5, 11.3–11.5, 11.7_

- [x] 6.1 Rebuild /merchants
  - Sửa files: `frontend/src/app/merchants/page.tsx`, `frontend/src/app/merchants/MerchantsPageClient.tsx`
  - Refactor `frontend/src/components/merchants/MerchantCard.tsx` và `MerchantGrid.tsx` để dùng PropertyCard variant
  - SearchBarPill anchored top
  - Category-strip filter chips (rounded-full button-sm)
  - 4-col grid desktop / 2-col tablet / 1-col mobile, gap-4
  - _Requirements: 7.1, 11.3, 11.4, 11.5_

- [x] 6.2 Rebuild /merchants/[id]
  - Sửa file: `frontend/src/app/merchants/[id]/page.tsx` (+ child files)
  - 2-col layout: body left (~64% — photo banner + amenity-rows + reviews-card grid + host-card) + ReservationCard sticky right (~32%)
  - Mobile: ReservationCard collapse fixed bottom bar, hide MobileBottomNav
  - _Requirements: 7.2, 7.5, 11.7_

- [x] 6.3 Rebuild /categories và /c/[slug]
  - Sửa files: `frontend/src/app/categories/page.tsx`, `frontend/src/app/c/[slug]/page.tsx`
  - Header → category page h1 (display-lg) → 4-col PropertyCard grid → Footer
  - _Requirements: 7.3, 11.3–11.5_

- [x] 6.4 Rebuild coupons pages
  - Sửa files:
    - `frontend/src/app/coupons/page.tsx`, `coupons/CouponsPageClient.tsx`
    - `frontend/src/app/platform-coupons/page.tsx`
    - `frontend/src/app/voucher/page.tsx`, `voucher/VoucherPageClient.tsx`
  - Refactor `frontend/src/components/coupon/CouponCard.tsx` để dùng PropertyCard variant `coupon` (priceLine "Giảm X% / -Y₫", badge `hot` cho coupon nổi bật)
  - 4-col grid pattern
  - _Requirements: 7.3, 7.4_

- [x] 6.5 Rebuild deals/laz/offers/share-deals
  - Sửa files page.tsx trong:
    - `/deals/1k`, `/laz` (+ `LazadaDealsClient.tsx`), `/offers`, `/share-deals`
  - Pattern marketplace với PropertyCard
  - _Requirements: 7.3_

## Phase 4d — Page Migration: Bucket C (User Dashboard)

- [x] 7. Migrate Bucket C pages
  - 13 routes: /dashboard, /transactions, /rewards, /saved, /notifications, /rank, /referral, /profile, /settings, /settings/devices, /settings/login-history, /settings/notifications, /settings/sessions, /wrapped
  - BalanceDisplay (64px) trên /dashboard và /rewards
  - 2-col layout (feed + side stack) trên dashboard, sidebar nav trên settings
  - _Requirements: 8.1–8.8, 11.5_

- [x] 7.1 Rebuild /dashboard
  - Sửa file: `frontend/src/app/dashboard/page.tsx`
  - Header → page h1 "Tổng quan hạt gạo" (display-lg) → BalanceDisplay → 2-col content (left: recent transactions feed; right sticky stack: rank progress, referral CTA HostCard, quick actions) → Footer
  - Replace `frontend/src/components/CoinBalanceCard.tsx` (gradient) bằng BalanceDisplay (typographic)
  - Mobile: collapse 2-col thành stacked single col
  - _Requirements: 8.1, 8.2, 8.8, 11.5_

- [x] 7.2 Rebuild /transactions
  - Sửa file: `frontend/src/app/transactions/page.tsx`
  - Refactor `frontend/src/components/transactions/TransactionList.tsx`
  - Filter bar (date-picker + status segmented chips) trên top
  - Body: list rows với hairline dividers, no card-per-row gradient
  - _Requirements: 8.3_

- [x] 7.3 Rebuild /rewards và /saved
  - Sửa files: `frontend/src/app/rewards/page.tsx`, `frontend/src/app/saved/page.tsx`
  - /rewards: BalanceDisplay + grid HostCard / ExperienceCard cho goals/savings jars
  - /saved: 4-col PropertyCard grid của saved items
  - _Requirements: 8.4, 8.5_

- [x] 7.4 Rebuild /notifications và /wrapped
  - Sửa files: `frontend/src/app/notifications/page.tsx`, `frontend/src/app/wrapped/[code]/page.tsx`
  - Pattern dashboard layout (h1 + content + footer)
  - _Requirements: 8.5_

- [x] 7.5 Rebuild /rank và /referral
  - Sửa files: `frontend/src/app/rank/page.tsx` + `rank/layout.tsx`, `frontend/src/app/referral/page.tsx` + `referral/layout.tsx`
  - Refactor `frontend/src/components/rank/RankBadge.tsx`, `RankList.tsx`, `RankProgressCard.tsx` dùng tokens mới
  - HostCard pattern cho rank tiers / referral profile
  - _Requirements: 8.6_

- [x] 7.6 Rebuild /profile và /settings/*
  - Sửa files: `frontend/src/app/profile/page.tsx`, `frontend/src/app/settings/page.tsx`, `settings/devices/`, `settings/login-history/`, `settings/notifications/`, `settings/sessions/`
  - Refactor `frontend/src/components/profile/AvatarUpload.tsx`, `BankAccountsManager.tsx`, `AccountLinkingSection.tsx` dùng tokens mới
  - 2-col với sticky left sidebar nav + content card right
  - Forms dùng TextInput primitive
  - _Requirements: 8.7_

## Phase 4e — Page Migration: Bucket D (Auth/Flow)

- [x] 8. Migrate Bucket D pages
  - 10 routes: /login, /register, /forgot-password, /payment, /payment/success, /payment/cancel, /withdraw, /nhap-don, /connect/messenger, /connect/telegram
  - Centered single-column 480px max, Header minimal
  - _Requirements: 9.1–9.4_

- [x] 8.1 Rebuild /login, /register, /forgot-password
  - Sửa files: `frontend/src/app/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx`
  - Header minimal (chỉ logo, hide product tabs trên auth pages)
  - Centered card max-w-[480px] mx-auto trên `bg-canvas`
  - Form fields dùng TextInput primitive
  - Social login buttons (Facebook, Google) dùng `<Button variant="secondary" className="w-full border border-hairline">`
  - Primary CTA full-width `<Button variant="primary" size="md" className="w-full">`
  - Refactor `frontend/src/components/auth/GoogleLoginButton.tsx`, `FacebookLoginButton.tsx`, `EmailVerificationModal.tsx` dùng tokens mới
  - _Requirements: 9.1, 9.2_

- [x] 8.2 Rebuild /payment, /withdraw, /nhap-don
  - Sửa files: `frontend/src/app/payment/page.tsx`, `payment/success/`, `payment/cancel/`, `withdraw/`, `nhap-don/page.tsx` + `nhap-don/layout.tsx`
  - ReservationCard pattern: price prominent (display-md), fields stacked, primary full-width CTA, fee breakdown (hairline border-t)
  - _Requirements: 9.3_

- [x] 8.3 Rebuild /connect/messenger, /connect/telegram
  - Sửa files: `frontend/src/app/connect/messenger/page.tsx`, `connect/telegram/page.tsx`
  - Centered 480px card với connect-status display + button-primary CTA
  - _Requirements: 9.4_

## Phase 4f — Page Migration: Bucket E (Specialized landing)

- [x] 9. Migrate Bucket E pages
  - ~10 routes: /shopee-hat-gao, /nhan-hat-gao, /hat-gao-disclaimer, /doi-thuong, /welcome-extension, /partner-tool, /partner-tool/[slug], /partner, /partner/dashboard, /partners, /partnership
  - Hero + 3-col benefit + button-pill CTA template
  - _Requirements: 10.1, 10.2, 10.3_

- [x] 9.1 Rebuild Shopee/hat-gao landing pages
  - Sửa files: `frontend/src/app/shopee-hat-gao/page.tsx` + `shopee-hat-gao/ShopeeXuClient.tsx`, `nhan-hat-gao/page.tsx`, `hat-gao-disclaimer/page.tsx`, `doi-thuong/page.tsx`, `welcome-extension/page.tsx`
  - Hero band (value prop + display-xl + button-pill CTA)
  - 3-col benefit grid (rounded-md + border-hairline cards)
  - Editorial bands → Footer
  - _Requirements: 10.1, 10.3_

- [x] 9.2 Rebuild partner pages
  - Sửa files: `frontend/src/app/partner-tool/page.tsx` + `partner-tool/PartnerLandingPage.tsx` + `partner-tool/[slug]/`, `partner/page.tsx`, `partner/dashboard/`, `partners/page.tsx`
  - Pattern landing (hero + benefits + pricing/CTA)
  - _Requirements: 10.2, 10.3_

## Phase 4g — Components còn lại (animata, mobile, seo)

- [x] 10. Cleanup các component cũ chưa migrate
  - Tokens consistency cho seo / mobile / animata components
  - Replace gradient/cookpad với canvas + ink + hairline
  - _Requirements: 14.5, 14.6_

- [x] 10.1 Refactor mobile components
  - Sửa files: `frontend/src/components/mobile/MobileBottomSheet.tsx`, `MobileCard.tsx`, `PullToRefresh.tsx`
  - Update tokens: bg-canvas, border-hairline, shadow-card
  - _Requirements: 14.5_

- [x] 10.2 Refactor animata effects
  - Sửa files: `frontend/src/components/animata/**/*.tsx`
  - Audit colors: keep brand-relevant cam moments, remove gradient noise nếu không serve UX
  - _Requirements: 14.5_

- [x] 10.3 Refactor misc components
  - Sửa files: `AdminAnnouncementBubble.tsx`, `DailyCheckinMini.tsx`, `marketing-page-hero.tsx`, `PriceHistoryChart.tsx`, `PriceHistoryInline.tsx`, `SavedProductsWidget.tsx`, `SocialChatWidget.tsx`, `Toast.tsx`
  - Update tokens dùng Airbnb scale
  - _Requirements: 14.5_

- [x] 10.4 Refactor seo components
  - Sửa files: `frontend/src/components/seo/RelatedBlogPosts.tsx`, `RelatedMerchants.tsx`
  - Card pattern dùng tokens mới
  - _Requirements: 14.5_

## Phase 5 — Cleanup legacy

- [x] 11. Remove legacy `vv-*` classes và verify token integrity
  - Run check-design-tokens.ts để xác định remaining violations
  - Remove deprecated CSS rules từ globals.css
  - Final visual QA pass
  - _Requirements: 14.5, 14.6, 15.2_

- [x] 11.1 Identify và replace remaining legacy class refs
  - Run grep: `grep -r "vv-cookpad-page\|vv-page\|vv-rice-paper\|vv-terrace\|vv-warm-panel\|vv-rewards-balance-card\|vv-soft-panel\|vv-field-lines\|vv-section-band" frontend/src/`
  - Replace mỗi reference: `vv-page` → remove (canvas đã default), `vv-rewards-balance-card` → BalanceDisplay component, etc.
  - _Requirements: 14.5_

- [x] 11.2 Remove deprecated CSS từ globals.css
  - Sửa file: `frontend/src/styles/globals.css`
  - Remove `.vv-cookpad-page`, `.vv-page`, `.vv-rice-paper`, `.vv-terrace-card::before`, `.vv-terrace-mist`, `.vv-page-terrace`, `.vv-warm-panel`, `.vv-rewards-balance-card` (gradient), `.vv-card-shadow`, `.vv-lift-shadow`, `.vv-warm-shadow`, `.vv-field-lines`, `.vv-soft-panel`, `.vv-section-band`, `.vv-terrace-card`
  - Giữ utility class accessibility/safari hiện có (safe-area, touch-feedback, etc.)
  - _Requirements: 14.6_

- [x] 11.3 Remove unused legacy CSS variables từ tokens.css
  - Sửa file: `frontend/src/styles/tokens.css`
  - Remove `--vv-clay`, `--vv-straw` nếu grep không còn ref
  - Giữ `--vv-orange`, `--vv-cream`, `--vv-paper`, `--vv-sprout`, `--vv-sprout-soft` (vẫn được dùng làm semantic alias)
  - _Requirements: 14.5, 14.6_

- [x] 11.4 Final token integrity check
  - Run `npm run lint:tokens` — phải pass exit code 0
  - Run `npm run build` — phải pass TypeScript compile
  - Document trong PR description: "Phase 5 cleanup complete — all design tokens use Airbnb-style scale"
  - _Requirements: 15.2, 15.3, 15.4_

## Phase 6 — Testing & Quality (cross-phase, có thể chạy song song với Phase 4)

- [x] 12. Setup testing infrastructure cho redesign
  - Verify Vitest hoặc Jest đang được setup trong frontend
  - Setup Playwright cho visual regression (optional nhưng recommended)
  - _Requirements: 15.1–15.6_

- [x] 12.1 Run unit test suite
  - Chạy `npm test` trong `frontend/`
  - Đảm bảo tất cả test trong `__tests__/*.test.tsx` pass
  - Check coverage cho các primitives mới ≥ 80%
  - _Requirements: 15.1_

- [x] 12.2 Setup visual regression test (optional)
  - Tạo `frontend/playwright.config.ts` (nếu chưa có)
  - Tạo test files cho representative pages mỗi bucket × 4 breakpoints (375 / 768 / 1280 / 1600)
  - Generate baseline snapshot trước Phase 4, compare sau mỗi phase
  - _Requirements: 15.5_

- [x] 12.3 Setup CI integration
  - Sửa file: `.github/workflows/ci.yml`
  - Thêm step `npm run lint:tokens` (block merge nếu fail)
  - Thêm step `npm test` (block merge nếu fail)
  - _Requirements: 15.3, 15.4_

- [x] 12.4 Performance verification
  - Run Lighthouse trên homepage và `/merchants` trước/sau migration
  - Đảm bảo LCP không regress (target: ≤ baseline + 5%)
  - Verify font preload, image lazy load, single shadow tier
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [x] 12.5 Accessibility audit
  - Run axe-core trên 5 pages tiêu biểu (homepage, merchants, dashboard, login, withdraw)
  - Verify color contrast ≥ AA cho text (ink #222 trên canvas, text-muted ≥ 4.5:1)
  - Verify primary CTA touch target ≥ 48×48px trên mobile
  - Verify keyboard navigation flow + focus ring visible
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9_

## Task Dependency Graph

```mermaid
flowchart TD
  P1[Phase 1: Tokens] --> P2[Phase 2: Primitives]
  P2 --> P3[Phase 3: Layout]
  P2 --> P4a[Phase 4a: Cards/Search/Balance Components]
  P3 --> P4b[Phase 4b: Bucket A - Marketing]
  P4a --> P4b
  P4a --> P4c[Phase 4c: Bucket B - Marketplace]
  P3 --> P4c
  P4a --> P4d[Phase 4d: Bucket C - Dashboard]
  P3 --> P4d
  P3 --> P4e[Phase 4e: Bucket D - Auth]
  P3 --> P4f[Phase 4f: Bucket E - Landing]
  P4a --> P4f
  P4b --> P4g[Phase 4g: Misc components]
  P4c --> P4g
  P4d --> P4g
  P4e --> P4g
  P4f --> P4g
  P4g --> P5[Phase 5: Cleanup]
  P1 --> P6[Phase 6: Testing setup]
  P6 -.runs alongside.-> P4b
  P6 -.runs alongside.-> P4c
  P6 -.runs alongside.-> P4d
```

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5"] },
    { "wave": 2, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "12"] },
    { "wave": 3, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8"] },
    { "wave": 4, "tasks": ["5.1", "5.2", "5.3", "5.4", "6.1", "6.2", "6.3", "6.4", "6.5", "7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "8.1", "8.2", "8.3", "9.1", "9.2", "12.1", "12.2", "12.3"] },
    { "wave": 5, "tasks": ["10.1", "10.2", "10.3", "10.4"] },
    { "wave": 6, "tasks": ["11.1", "11.2", "11.3", "11.4"] },
    { "wave": 7, "tasks": ["12.4", "12.5"] }
  ]
}
```

## Notes

- Phase 1 phải hoàn thành trước tiên (foundation).
- Phase 2 và Phase 4a có thể chạy song song sau Phase 1 (Phase 4a chỉ phụ thuộc Phase 2 cho IconButton/Badge primitives).
- Phase 3 (Layout) phụ thuộc Phase 2.
- Phase 4b–4f (Page Migration) có thể chạy song song với nhau sau khi Phase 3 và Phase 4a xong, mỗi bucket 1 PR riêng để giảm merge conflict.
- Phase 5 (Cleanup) chỉ bắt đầu sau khi tất cả Bucket migration xong.
- Phase 6 (Testing) chạy xuyên suốt — setup từ Phase 1, run thường xuyên qua mỗi phase.
