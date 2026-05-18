# Requirements Document

> Airbnb-style Redesign cho VunVen

## Glossary

| Thuật ngữ | Định nghĩa |
|---|---|
| **Airbnb design system** | Bộ design tokens và component pattern lấy từ `npx getdesign@latest add airbnb` (file `airbnb/DESIGN.md`) — clean white canvas, single voltage primary color, photography-led, soft shape language, modest typography weights, single shadow tier. |
| **Single voltage** | Pattern dùng đúng 1 brand color cho mọi primary moment trên site. VunVen giữ cam `#f47b20` thay cho Rausch `#ff385c` của Airbnb. |
| **Rausch** | Tên Airbnb đặt cho brand color đỏ `#ff385c` của họ. Trong design này KHÔNG dùng Rausch — giữ cam VunVen. |
| **Hạt gạo** | Public-facing reward unit của VunVen (legacy backend field: `coins`, `coinBalance`). User tích hạt gạo khi mua sắm qua affiliate link. |
| **Property card** | Tên thuật ngữ Airbnb cho card hiển thị listing. Trong VunVen được generic hóa cho merchant-card / deal-card / coupon-card / reward-card. |
| **Search bar pill** | Search bar pill-shape phong cách Airbnb với segments được phân chia bởi 1px hairline divider, kết thúc bằng search-orb tròn. |
| **Search orb** | Nút search tròn 48×48 màu cam ở phải search bar — moment cam đậm nhất homepage. |
| **Top nav (product tabs)** | Header với 3 tab sản phẩm chính ở giữa. VunVen map sang: "Nhận hạt gạo" / "Hũ mục tiêu" / "Cẩm nang". |
| **Reservation card** | Card sticky right rail trên `/merchants/[id]` (Airbnb listing detail). VunVen adapt cho `/withdraw`, `/payment`. |
| **Balance display** | Adapted từ `rating-display-card` Airbnb (64px / 700) — dùng để hiển thị số dư hạt gạo trên dashboard. |
| **Hot moment** | Element duy nhất hoặc rất ít trên page có background cam (primary color) — pattern dùng tiết chế của Airbnb. |
| **Hairline** | 1px border subtle (`#dddddd`) — Airbnb dùng cho divider giữa search segments, table separator, footer divider. |
| **Canvas** | Page floor — Airbnb dùng pure white `#ffffff`. Thay thế `cream #faf9f6` của VunVen hiện tại. |
| **Bucket A/B/C/D/E** | 5 nhóm route theo loại trang để áp dụng layout pattern khác nhau: A=Marketing, B=Marketplace, C=Dashboard, D=Auth/Flow, E=Specialized landing. |
| **Phase 1–5** | 5 giai đoạn migration: 1=Tokens, 2=Primitives, 3=Layout, 4=Pages bucket-by-bucket, 5=Cleanup legacy. |
| **PBT** | Property-Based Test. Trong feature này không generate input random nhưng các invariant về token integrity được verify bằng script scan codebase. |
| **WCAG AA** | Web Content Accessibility Guidelines level AA — chuẩn contrast 4.5:1 cho text thường, 3:1 cho large text. |

## Introduction

Feature này làm lại toàn bộ giao diện frontend của VunVen (vunven.vn — nền tảng hạt gạo thưởng mua sắm online) theo phong cách Airbnb design system, áp dụng cho ~60 routes/pages.

Brand color cam VunVen `#f47b20` được giữ nguyên làm "single voltage" theo cách Airbnb dùng Rausch — tiết chế, chỉ áp dụng cho primary CTA, search orb, hot moments. Mọi visual language khác (typography modest, single shadow tier, soft shape language, generous whitespace, white canvas) áp dụng từ tinh thần Airbnb.

Mục tiêu: nâng visual quality, nhất quán cross-page, cải thiện accessibility (WCAG AA, 48px touch target), giữ Vietnamese copy nguyên vẹn, không break business logic / API / route.

Migration thực hiện theo 5 phase (tokens → primitives → layout → page buckets → cleanup) để giảm risk visual regression.

## Requirements

### Requirement 1: Design Token System

**User Story:**
Là một developer maintain frontend VunVen, tôi muốn có một bộ design token nhất quán dựa trên thiết kế Airbnb, để mọi component và page dùng cùng bảng màu, type scale, spacing và shadow — thay vì hex literal hay magic number rải rác.

#### Acceptance Criteria

1.1. WHEN file `frontend/src/styles/tokens.css` được tạo, THEN nó SHALL chứa CSS custom properties cho tất cả color tokens: `--vv-primary`, `--vv-primary-active`, `--vv-primary-disabled`, `--vv-on-primary`, `--vv-ink`, `--vv-body`, `--vv-text-muted`, `--vv-text-muted-soft`, `--vv-canvas`, `--vv-surface-soft`, `--vv-surface-strong`, `--vv-hairline`, `--vv-hairline-soft`, `--vv-border-strong`, `--vv-error`, `--vv-error-hover`, `--vv-success`, `--vv-warning`, `--vv-legal-link`, `--vv-scrim`.

1.2. WHEN tokens.css được tạo, THEN `--vv-primary` SHALL bằng `#f47b20` (giữ brand color VunVen, không dùng Rausch `#ff385c`).

1.3. WHEN tokens.css được tạo, THEN nó SHALL chứa các CSS variables cho rounded scale: `--vv-rounded-xs` (4px), `--vv-rounded-sm` (8px), `--vv-rounded-md` (14px), `--vv-rounded-lg` (20px), `--vv-rounded-xl` (32px), `--vv-rounded-full` (9999px).

1.4. WHEN tokens.css được tạo, THEN nó SHALL chứa spacing scale: `--vv-space-xxs` (2px) đến `--vv-space-section` (64px).

1.5. WHEN tokens.css được tạo, THEN nó SHALL chứa định nghĩa shadow đơn `--vv-shadow-card` matching Airbnb single-tier spec.

1.6. WHEN tokens.css được tạo, THEN nó SHALL giữ legacy aliases `--vv-orange`, `--vv-cream`, `--vv-paper`, `--vv-rice`, `--vv-soil`, `--vv-brown`, `--vv-muted`, `--vv-border`, `--vv-sprout`, `--vv-sprout-soft`, `--vv-straw`, `--vv-clay`, `--vv-orange-hover` cho backward compatibility, mỗi alias point sang token mới tương ứng.

1.7. WHEN `frontend/tailwind.config.ts` được update, THEN `theme.extend.colors` SHALL có các key mới: `ink`, `body`, `canvas`, `hairline`, `hairline-soft`, `border-strong`, `surface-soft`, `surface-strong`, `on-primary`, `scrim`, `legal-link` — mỗi key bind vào CSS variable tương ứng.

1.8. WHEN `tailwind.config.ts` được update, THEN `theme.extend.fontSize` SHALL chứa toàn bộ typography scale: `display-xl`, `display-lg`, `display-md`, `display-sm`, `rating-display`, `title-md`, `title-sm`, `body-md`, `body-sm`, `caption`, `caption-sm`, `badge`, `micro-label`, `uppercase-tag`, `button-md`, `button-sm`, `link`, `nav-link` với size/lineHeight/letterSpacing/fontWeight đúng theo design.md table.

1.9. WHEN `tailwind.config.ts` được update, THEN `theme.extend.borderRadius` SHALL override existing values và set `xs:4px, sm:8px, md:14px, lg:20px, xl:32px, full:9999px`.

1.10. WHEN `tailwind.config.ts` được update, THEN `theme.extend.boxShadow` SHALL có key `card` và `card-rest` cùng value matching Airbnb single shadow definition, plus `flat: 'none'`.

1.11. WHEN `tailwind.config.ts` được update, THEN `theme.extend.screens` SHALL có thêm `tablet: '744px'`, `desktop: '1128px'`, `wide: '1440px'` (additive — không xóa default screens).

1.12. WHEN `frontend/src/styles/globals.css` được update, THEN body background SHALL là `var(--vv-canvas)` (white) thay vì cream cũ.

1.13. WHEN deprecated utility classes được handle, THEN `.vv-cookpad-page`, `.vv-page`, `.vv-rice-paper`, `.vv-terrace-card`, `.vv-page-terrace`, `.vv-warm-panel`, `.vv-rewards-balance-card`, `.vv-field-lines`, `.vv-soft-panel`, `.vv-section-band` SHALL được giữ trong globals.css NHƯNG gradient/texture được trung hòa thành plain white surface để legacy page không bị vỡ visual.

1.14. WHEN `frontend/scripts/check-design-tokens.ts` được tạo, THEN script SHALL scan `frontend/src/**/*.{tsx,ts}` (exclude tests/node_modules), regex match hex/rgb literals, và fail nếu literal không nằm trong allowlist tokens.

### Requirement 2: UI Primitives — Button & Form

**User Story:**
Là một user của VunVen trên cả desktop và mobile, tôi muốn buttons và form input nhất quán theo phong cách Airbnb (8px radius, 48px height cho primary, focus 2px ink ring, no glow), để giao diện cảm giác rõ ràng, modest và accessible.

#### Acceptance Criteria

2.1. WHEN `frontend/src/components/ui/button.tsx` được refactor, THEN component SHALL support variants: `primary`, `secondary`, `tertiary`, `pill`, `ghost`, `outline`, `destructive` — backward compatible với existing variants.

2.2. WHEN Button render variant `primary`, THEN background SHALL là `bg-vv-orange`, text SHALL là `text-on-primary`, hover SHALL là `bg-vv-orange-hover`, disabled SHALL là pale `var(--vv-primary-disabled)`.

2.3. WHEN Button render variant `secondary`, THEN background SHALL là `bg-canvas` (white), text SHALL là `text-ink`, border SHALL là 1px `border-ink`.

2.4. WHEN Button render với size `md`, THEN height SHALL là 48px (`h-12`), padding SHALL là `px-6`, font SHALL là `text-button-md`, radius SHALL là `rounded-sm` (8px).

2.5. WHEN Button render với size `pill`, THEN border-radius SHALL là `rounded-full`.

2.6. WHEN Button focused (keyboard), THEN focus ring SHALL là 2px solid ink (`ring-2 ring-ink`), KHÔNG offset, KHÔNG glow.

2.7. WHEN `frontend/src/components/ui/text-input.tsx` được tạo, THEN component SHALL accept `label`, `error`, `helper` props, render stacked label trên input, error/helper text dưới input.

2.8. WHEN TextInput render default state, THEN height SHALL là 56px (`h-14`), border SHALL là 1px `border-hairline`, radius SHALL là `rounded-sm` (8px), background SHALL là `bg-canvas`.

2.9. WHEN TextInput focused, THEN border SHALL chuyển thành 2px solid `border-ink` — không glow, không ring.

2.10. WHEN TextInput có `error` prop, THEN border SHALL là `border-vv-error`, error message SHALL render dưới với `text-caption-sm text-vv-error`.

2.11. WHEN `frontend/src/components/ui/icon-button.tsx` được tạo, THEN component SHALL support variants `circle` (surface-strong fill) và `outline` (canvas + hairline border), sizes `sm` (32px) và `md` (40px), prop `active` (cam fill cho heart save state).

2.12. WHEN IconButton render với visual size 32px, THEN parent padding SHALL đảm bảo touch tap area ≥44×44px.

2.13. WHEN `frontend/src/components/ui/badge.tsx` được refactor, THEN component SHALL support variants `hot`, `guestFav`, `neutral`, `success`, `pending`, `error` — sizes `sm` và `md` đều rounded-full.

2.14. WHEN `frontend/src/components/ui/new-tag.tsx` được tạo, THEN component SHALL render uppercase tag 8px/700/0.32px tracking với label "MỚI" (default) trong rounded-full pill, dùng class `text-uppercase-tag`.

### Requirement 3: UI Primitives — Cards & Display

**User Story:**
Là một user xem danh sách merchant/deal/coupon trên VunVen, tôi muốn các card nhất quán theo phong cách Airbnb (1:1 image, rounded 14px, hot badge floating top-left, save heart top-right, meta beneath) — và số dư hạt gạo trên dashboard hiển thị nổi bật bằng typography 64px.

#### Acceptance Criteria

3.1. WHEN `frontend/src/components/ui/property-card.tsx` được tạo, THEN component SHALL accept props: `href`, `image`, `images?` (carousel), `badge?`, `title`, `metaLines?`, `rating?`, `priceLine?`, `saved?`, `onSaveToggle?`, `aspectRatio` (default 'square').

3.2. WHEN PropertyCard render, THEN image SHALL clip với `rounded-md` (14px), wrapper SHALL là `<Link href={href}>`, photo plate SHALL có `aspect-square` (default).

3.3. WHEN PropertyCard có `badge`, THEN badge SHALL float absolute top-3 left-3 trên ảnh, dùng Badge variant matching `badge.variant`.

3.4. WHEN PropertyCard có `onSaveToggle`, THEN heart button (IconButton) SHALL float absolute top-3 right-3, fill cam khi `saved=true`.

3.5. WHEN PropertyCard render meta block, THEN title SHALL là `text-title-md text-ink line-clamp-2`, metaLines SHALL là `text-body-sm text-vv-textMuted`, priceLine.primary SHALL là `text-body-sm text-ink font-semibold`.

3.6. WHEN multiple PropertyCards render trong grid, THEN gap SHALL là 16px (Tailwind `gap-4` hoặc `gap-sec-base`).

3.7. WHEN `frontend/src/components/ui/balance-display.tsx` được tạo, THEN component SHALL accept `amount: number`, `pendingAmount?: number`, `unit?: string` (default 'hạt gạo').

3.8. WHEN BalanceDisplay render, THEN amount SHALL hiển thị dùng `text-rating-display text-ink tabular-nums` (64px/700), formatted với `vi-VN` locale (dấu chấm phân cách hàng nghìn).

3.9. WHEN BalanceDisplay có `pendingAmount > 0`, THEN dòng "+{pending} đang chờ duyệt" SHALL render dưới, `text-body-sm text-vv-textMuted`.

3.10. WHEN BalanceDisplay render, THEN component SHALL KHÔNG dùng gradient background (replaces `.vv-rewards-balance-card`).

3.11. WHEN `frontend/src/components/ui/host-card.tsx` được tạo, THEN component SHALL render rounded-md, border-hairline, bg-canvas, shadow-card, p-6, flex column với avatar + title-md + badge + body-sm muted + secondary CTA.

3.12. WHEN `frontend/src/components/ui/reservation-card.tsx` được tạo, THEN component SHALL render desktop sticky right rail (`sticky top-24`) với rounded-md + border-hairline + shadow-card + p-6, contain price line (display-md) + fields slot + primary full-width CTA + optional fee breakdown (hairline divider top).

3.13. WHEN ReservationCard render trên mobile (<744px), THEN component SHALL switch sang fixed bottom bar (`fixed bottom-0 inset-x-0 z-40`) chỉ chứa price summary và CTA.

3.14. WHEN `frontend/src/components/ui/experience-card.tsx` được tạo, THEN component SHALL render aspect-ratio 4:5, rounded-md, optional NEW tag top-left, heart top-right, single-line title beneath với `text-title-md`.

3.15. WHEN `frontend/src/components/ui/amenity-row.tsx` và `reviews-card.tsx` được tạo, THEN chúng SHALL render plain rows/grid không card surface, body-md text, hairline divider boundaries.

### Requirement 4: SearchBarPill và Top Navigation

**User Story:**
Là một user vào trang chủ hoặc trang `/merchants`, tôi muốn thấy search bar pill phong cách Airbnb (white pill, 3 segments, cam search orb 48×48 ở phải) và top navigation với 3 product tabs ("Nhận hạt gạo" / "Hũ mục tiêu" / "Cẩm nang") để dễ điều hướng.

#### Acceptance Criteria

4.1. WHEN `frontend/src/components/ui/search-bar-pill.tsx` được tạo, THEN component SHALL accept `segments: SearchBarSegment[]` (2-3), `onSearch: () => void`, `collapsed?: boolean`, `ariaLabel?: string`.

4.2. WHEN SearchBarPill render desktop expanded, THEN container SHALL là `rounded-full bg-canvas h-16 shadow-card border border-hairline-soft`, segments separated bởi 1px hairline divider.

4.3. WHEN SearchBarPill render desktop, THEN search-orb SHALL là circular 48×48 (`h-12 w-12 rounded-full bg-vv-orange`) ở right edge, contain Search icon (lucide) màu trắng.

4.4. WHEN SearchBarPill render mobile collapsed (`collapsed=true`), THEN component SHALL render single tappable button `rounded-full bg-canvas h-14 shadow-card` với placeholder text "Tìm kiếm cửa hàng...".

4.5. WHEN user click search-orb hoặc nhấn Enter trong segment, THEN `onSearch` callback SHALL được gọi.

4.6. WHEN `frontend/src/components/layout/Header.tsx` được rebuild, THEN component SHALL render layout 3 phần: Logo (left) | 3 product tabs (center, hidden < tablet) | right cluster (right) — sticky top, height 80px desktop / 64px mobile, 1px bottom hairline border.

4.7. WHEN Header render product tabs, THEN list SHALL là: `[{label:'Nhận hạt gạo', href:'/merchants'}, {label:'Hũ mục tiêu', href:'/rewards'}, {label:'Cẩm nang', href:'/blog'}]` — mỗi tab text-nav-link.

4.8. WHEN một product tab match `pathname` hiện tại, THEN tab SHALL có active state: `text-ink` + `border-b-2 border-ink`. Inactive tabs SHALL có `text-vv-textMuted`.

4.9. WHEN Header render unauthenticated state, THEN right cluster SHALL có button-tertiary "Đăng nhập" + button-secondary "Đăng ký".

4.10. WHEN Header render authenticated state, THEN right cluster SHALL có CoinChip (compact pill bg-orange-tint hiển thị balance hạt gạo) + UserAvatarMenu (dropdown menu).

4.11. WHEN scrollY > 10, THEN header SHALL có `shadow-card` class. Khi scrollY ≤ 10, header SHALL có `shadow-flat` (none).

4.12. WHEN Header render mobile (<744px), THEN product tabs SHALL hidden, chỉ hiện logo + back button (nếu không phải main page) + 1 right item (avatar nếu auth, "Đăng nhập" link nếu unauth).

4.13. WHEN Header dropdown menu mở, THEN dropdown SHALL render với rounded-md, border-hairline, bg-canvas, shadow-card, không glow.

### Requirement 5: Footer

**User Story:**
Là một user duyệt VunVen, tôi muốn footer phong cách Airbnb (3 cột text white surface, không contrast band, legal-band dưới với social + lang/currency picker) để cảm nhận sự nhất quán xuyên suốt site.

#### Acceptance Criteria

5.1. WHEN `frontend/src/components/layout/Footer.tsx` được rebuild, THEN component SHALL render `<footer class="border-t border-hairline bg-canvas">` — KHÔNG dùng cream gradient.

5.2. WHEN Footer render desktop, THEN content SHALL là 3 columns (Hỗ trợ / Hợp tác / Vun Vén), gutter 24px, mỗi column có title-sm head và body-sm link rows.

5.3. WHEN Footer render mobile, THEN 3 columns SHALL collapse thành 1 column stacked.

5.4. WHEN Footer render legal-band, THEN nó SHALL là 1 row dưới `border-t border-hairline`, content `text-caption-sm text-vv-textMuted`, contain: copyright "© 2026 Vun Vén · vunven.vn", links Privacy/Terms, lang picker "🌐 Tiếng Việt (VN)", currency "VND", social icons (Facebook + Telegram).

5.5. WHEN `frontend/src/components/ui/footer-column.tsx` được tạo, THEN component SHALL render 1 cột với prop `title` và `links: { label: string; href: string }[]`.

5.6. WHEN section spacing render, THEN py-section (64px) SHALL được apply trên outer container.

### Requirement 6: Page Migration — Bucket A (Marketing/Public)

**User Story:**
Là một user truy cập homepage, blog, about, FAQ, etc, tôi muốn các page marketing render với hero generous + editorial bands 64px gap + footer light, theo tinh thần Airbnb.

#### Acceptance Criteria

6.1. WHEN `/` (homepage) được rebuild, THEN nó SHALL render TopNav → hero band (display-xl headline + SearchBarPill) → 4-col PropertyCard grid (top merchants) → 6-col city-link grid (categories) → editorial band → Footer.

6.2. WHEN homepage hero render, THEN heading SHALL dùng `text-display-xl text-ink`, KHÔNG dùng gradient text.

6.3. WHEN `/blog` và `/blog/[slug]` được rebuild, THEN background SHALL là `bg-canvas`, content max-width 1080px, text-body-md text-ink.

6.4. WHEN blog content render, THEN `.blog-step` SHALL có `border-l border-hairline` callout (KHÔNG gradient cam), `.blog-content a` SHALL dùng `text-ink underline` thay vì cam gradient.

6.5. WHEN `/about`, `/how-it-works`, `/extension`, `/download`, `/guide`, `/community`, `/announcements`, `/careers`, `/careers/[slug]`, `/press`, `/contact`, `/faq`, `/terms`, `/privacy`, `/partnership` được rebuild, THEN mỗi page SHALL có Header + editorial bands 64px gap + Footer; CTA pill cam dùng `<Button variant="pill">`.

6.6. WHEN page Bucket A render, THEN max-width container SHALL ≤ 1280px (editorial cap).

### Requirement 7: Page Migration — Bucket B (Marketplace/Discovery)

**User Story:**
Là một user duyệt cửa hàng và voucher, tôi muốn `/merchants`, `/coupons`, `/categories` render với SearchBarPill anchored top + category chip filter + 4-col PropertyCard grid; và `/merchants/[id]` render với 2-col layout (body left + ReservationCard sticky right).

#### Acceptance Criteria

7.1. WHEN `/merchants` được rebuild, THEN page SHALL render TopNav (sticky search-bar-pill in nav bar) → category-strip filter chips (rounded-full button-sm) → 4-col PropertyCard grid (gap-4) → Footer.

7.2. WHEN `/merchants/[id]` được rebuild, THEN page SHALL render 2-col layout: body left (~64% width: photo banner, amenity-rows, reviews-card grid) + ReservationCard sticky right (~32% width).

7.3. WHEN `/categories`, `/coupons`, `/platform-coupons`, `/deals/1k`, `/laz`, `/offers`, `/voucher`, `/share-deals`, `/c/[slug]` được rebuild, THEN mỗi page SHALL render với layout marketplace: header → optional search/filter → grid (4-col desktop, 2-col tablet, 1-col mobile) PropertyCard / coupon-variant.

7.4. WHEN PropertyCard variant `coupon` render, THEN price line SHALL hiển thị "Giảm X% / -Y₫" và badge `hot` cho coupon nổi bật.

7.5. WHEN `/merchants/[id]` mobile render, THEN ReservationCard SHALL collapse sang fixed bottom bar (price + CTA), hide MobileBottomNav để tránh chồng nav.

### Requirement 8: Page Migration — Bucket C (User Dashboard)

**User Story:**
Là một user đã đăng nhập, tôi muốn `/dashboard` hiển thị BalanceDisplay 64px ấn tượng + 2-col content (transactions feed left + side card stack right); và các page `/transactions`, `/profile`, `/settings/*` render nhất quán theo cùng pattern.

#### Acceptance Criteria

8.1. WHEN `/dashboard` được rebuild, THEN page SHALL render TopNav → page h1 (display-lg "Tổng quan hạt gạo") → BalanceDisplay (64px amount) → 2-col content → Footer.

8.2. WHEN dashboard 2-col render, THEN left col (~64%) SHALL có recent transactions list/feed, right col (~32%) SHALL có sticky stack: rank progress card, referral CTA HostCard, quick actions.

8.3. WHEN `/transactions` được rebuild, THEN page SHALL có filter bar (date-picker + status segmented) trên top, body là table-like list dùng hairline dividers (no card-per-row gradient).

8.4. WHEN `/rewards` được rebuild, THEN page SHALL render BalanceDisplay + grid của HostCard / ExperienceCard cho goals/savings jars.

8.5. WHEN `/saved`, `/notifications`, `/wrapped` được rebuild, THEN mỗi page SHALL theo pattern dashboard layout (h1 → content → footer).

8.6. WHEN `/rank`, `/referral` được rebuild, THEN render với HostCard pattern cho rank tiers / referral profile.

8.7. WHEN `/profile`, `/settings`, `/settings/devices`, `/settings/login-history`, `/settings/notifications`, `/settings/sessions` được rebuild, THEN page SHALL render 2-col với sticky left sidebar nav + content card right; form dùng TextInput.

8.8. WHEN dashboard render trên mobile, THEN 2-col SHALL collapse thành stacked single-col (balance display first, side cards xen kẽ với feed).

### Requirement 9: Page Migration — Bucket D (Auth/Flow)

**User Story:**
Là một user đăng nhập, đăng ký, hoặc thực hiện withdrawal/payment, tôi muốn UI gọn gàng centered single-column 480px max, TextInput với stacked label rõ ràng, primary button 48px full-width.

#### Acceptance Criteria

9.1. WHEN `/login`, `/register`, `/forgot-password` được rebuild, THEN page SHALL render Header minimal (chỉ logo, no product tabs) + centered card max-w-[480px] mx-auto trên `bg-canvas`.

9.2. WHEN auth form render, THEN field SHALL dùng TextInput (label trên), social login buttons SHALL có equal width và `border border-hairline`, primary CTA SHALL full-width `<Button variant="primary" size="md" className="w-full">`.

9.3. WHEN `/payment`, `/payment/success`, `/payment/cancel`, `/withdraw`, `/nhap-don` được rebuild, THEN page SHALL render ReservationCard pattern (price prominent, fields stacked, primary full-width CTA, fee breakdown).

9.4. WHEN `/connect/messenger`, `/connect/telegram` được rebuild, THEN page SHALL render centered 480px card với connect-status display + button-primary CTA.

### Requirement 10: Page Migration — Bucket E (Specialized landing)

**User Story:**
Là một user truy cập specialized landing pages (Shopee hạt gạo, đổi thưởng, partner tool, etc.), tôi muốn UI có hero band rõ ràng + 3-col benefit grid + button-pill CTA — phong cách marketing Airbnb-style.

#### Acceptance Criteria

10.1. WHEN `/shopee-hat-gao`, `/nhan-hat-gao`, `/hat-gao-disclaimer`, `/doi-thuong`, `/welcome-extension` được rebuild, THEN mỗi page SHALL render hero band (value prop + display-xl + button-pill CTA) → 3-col benefit grid (rounded-md + border-hairline cards) → editorial bands → Footer.

10.2. WHEN `/partner-tool`, `/partner-tool/[slug]`, `/partner`, `/partner/dashboard`, `/partners`, `/partnership` được rebuild, THEN mỗi page SHALL render với pattern landing (hero + benefits + pricing/CTA).

10.3. WHEN landing CTA button dùng pill variant, THEN nó SHALL là `<Button variant="pill" size="md">` với `rounded-full` shape language.

### Requirement 11: Mobile Responsive Behavior

**User Story:**
Là một user dùng mobile (<744px), tôi muốn UI collapse hợp lý: top nav chỉ logo + auth, search bar single tappable pill, property cards 1-up, reservation card thành fixed bottom bar.

#### Acceptance Criteria

11.1. WHEN viewport < 744px, THEN Header SHALL hide product tabs (chỉ logo + back button + 1 right item).

11.2. WHEN viewport < 744px, THEN MobileBottomNav SHALL hiển thị các tab: Home / Merchants / Rewards / Profile / Notifications (refresh tokens phong cách Airbnb).

11.3. WHEN viewport < 744px, THEN PropertyCard grid SHALL render 1 column.

11.4. WHEN viewport 744-1128px (tablet), THEN PropertyCard grid SHALL render 2 columns.

11.5. WHEN viewport 1128-1440px (desktop), THEN PropertyCard grid SHALL render 4 columns.

11.6. WHEN viewport > 1440px (wide), THEN content SHALL cap tại max-w-[1440px] cho marketplace/listing, max-w-[1280px] cho editorial.

11.7. WHEN page có ReservationCard và viewport < 744px, THEN MobileBottomNav SHALL hidden để tránh overlap, ReservationCard SHALL fixed bottom với CTA + price summary.

11.8. WHEN search-bar-pill render mobile, THEN nó SHALL collapse sang single tappable button.

### Requirement 12: Accessibility

**User Story:**
Là một user dùng keyboard hoặc trợ năng, tôi muốn UI VunVen đáp ứng WCAG AA: 48px touch target cho primary CTA, focus 2px ink, color contrast đủ, motion-reduce respect.

#### Acceptance Criteria

12.1. WHEN bất kỳ Button render với variant primary, THEN computed height SHALL ≥ 48px trên mobile.

12.2. WHEN bất kỳ button focused via keyboard, THEN focus ring SHALL là 2px solid `var(--vv-ink)`, không glow, không offset.

12.3. WHEN body text render với `text-ink` trên `bg-canvas`, THEN contrast ratio SHALL ≥ 14:1 (#222 trên white).

12.4. WHEN body text render với `text-vv-textMuted`, THEN contrast ratio SHALL ≥ 4.5:1 (AA).

12.5. WHEN button-primary render text, THEN contrast white-on-orange SHALL ≥ 3:1; nếu fail, primary token SHALL được darken sang `#e26c14`.

12.6. WHEN user prefers `prefers-reduced-motion: reduce`, THEN tất cả animations SHALL có `animation-duration: 0.01ms` (giữ existing rule trong globals.css).

12.7. WHEN PropertyCard render heart button, THEN element SHALL có `aria-label` (e.g. "Lưu" hoặc "Bỏ lưu").

12.8. WHEN Top Nav render, THEN container SHALL có `role="navigation"` và `aria-label="Main navigation"`.

12.9. WHEN SearchBarPill render, THEN segments SHALL có ARIA roles (`role="searchbox"` hoặc `role="combobox"`).

### Requirement 13: Performance

**User Story:**
Là một user trên kết nối chậm hoặc thiết bị yếu, tôi muốn page render nhanh, image lazy-load, font preload, không có layout shift do shadow nhiều tier.

#### Acceptance Criteria

13.1. WHEN homepage và `/merchants` load, THEN LCP SHALL không tệ hơn baseline trước migration (đo bằng Lighthouse hoặc Web Vitals).

13.2. WHEN PropertyCard image render, THEN component SHALL dùng `next/image` với `sizes` matching grid breakpoints.

13.3. WHEN PropertyCard render trong grid, THEN chỉ 4 card đầu (first row desktop) SHALL có `priority`; còn lại lazy load.

13.4. WHEN font Google Sans load, THEN nó SHALL dùng `next/font/local` với `display: 'swap'` (giữ existing logic).

13.5. WHEN sticky header scroll, THEN chỉ class `shadow-card` toggle, không re-render con của Header.

13.6. WHEN element áp shadow, THEN chỉ 1 boxShadow definition (`shadow-card`) được dùng — không multiple shadow per element.

### Requirement 14: Backward Compatibility

**User Story:**
Là một developer maintain frontend trong quá trình migration, tôi muốn legacy `vv-*` classes và CSS variables vẫn hoạt động trong các phase đầu để page chưa migrate không bị vỡ.

#### Acceptance Criteria

14.1. WHEN Phase 1 hoàn thành, THEN `var(--vv-orange)` SHALL vẫn resolve thành `#f47b20` (alias sang `--vv-primary`).

14.2. WHEN Phase 1 hoàn thành, THEN `var(--vv-cream)` SHALL resolve thành `#ffffff` (alias sang `--vv-canvas`) — không phải cream cũ.

14.3. WHEN Phase 1 hoàn thành, THEN class `.vv-page`, `.vv-cookpad-page` SHALL vẫn render (background trắng), không gradient cam-cream.

14.4. WHEN Phase 1 hoàn thành, THEN class `.vv-rewards-balance-card` SHALL vẫn render (white card, no gradient) — page legacy chưa migrate vẫn không vỡ.

14.5. WHEN Phase 5 cleanup hoàn thành, THEN scripts/check-design-tokens.ts SHALL không tìm thấy any reference tới `var(--vv-clay)`, `var(--vv-straw)`, `var(--vv-cream)` (gradient legacy) trong `frontend/src/`.

14.6. WHEN Phase 5 cleanup hoàn thành, THEN globals.css SHALL không còn `.vv-rice-paper`, `.vv-terrace-*`, `.vv-warm-panel`, `.vv-rewards-balance-card` (gradient), `.vv-soft-panel`, `.vv-field-lines`, `.vv-section-band` definitions.

### Requirement 15: Testing & Quality Gates

**User Story:**
Là một developer release feature này, tôi muốn có test suite (unit + integration + visual regression + token integrity script) để đảm bảo migration không gây regression.

#### Acceptance Criteria

15.1. WHEN component primitive được tạo (Button, TextInput, IconButton, PropertyCard, SearchBarPill, BalanceDisplay), THEN mỗi component SHALL có test file `__tests__/{name}.test.tsx` với cover variants × sizes × states.

15.2. WHEN `frontend/scripts/check-design-tokens.ts` chạy, THEN script SHALL fail (exit code ≠ 0) nếu phát hiện hex literal ngoài allowlist trong `frontend/src/**/*.{tsx,ts}`.

15.3. WHEN CI pipeline chạy, THEN `npm run lint:tokens` SHALL được include và block merge nếu fail.

15.4. WHEN `npm run build` chạy trên `frontend/`, THEN TypeScript compile SHALL pass không error.

15.5. WHEN Playwright visual regression test chạy (optional Phase 4 onwards), THEN snapshot SHALL match baseline với tolerance ≤ 0.1% pixel diff per page.

15.6. WHEN unit test đo touch target, THEN `<Button variant="primary" size="md">` rendered DOMRect height SHALL ≥ 48px.
