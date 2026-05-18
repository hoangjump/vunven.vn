# Design — Airbnb-style Redesign cho VunVen

## Overview

VunVen (vunven.vn) là nền tảng hạt gạo thưởng mua sắm online. Frontend hiện tại dùng phong cách "warm cookpad" với nhiều gradient cam–nâu, utility class `vv-*` (rice-paper, terrace, warm-panel...), shadow nhiều tier, brand voice rời rạc giữa các page.

User chạy `npx getdesign@latest add airbnb` → có file `airbnb/DESIGN.md` chứa design tokens phong cách Airbnb. Thiết kế này áp dụng tinh thần Airbnb cho toàn bộ giao diện VunVen — **giữ brand color cam VunVen `#f47b20`** thay vì Rausch `#ff385c` của Airbnb.

**Mục tiêu thiết kế:**
1. **Single voltage** — Cam VunVen là brand color duy nhất, dùng tiết chế cho primary CTA, search-orb, hot moments. Mỗi page chỉ có 1–2 "moment cam".
2. **Photography-led, content-first** — Nội dung (merchant logo, deal image, balance number, danh sách giao dịch) là nhân vật chính. Type weight modest (400–700), không heavy 800–900.
3. **Soft shape language** — Buttons 8px, cards 14px, search bar full pill, icon button circle. Không có hard corner trên control element.
4. **Generous whitespace với marketplace density** — Section padding 64px, card gutter 16px. Open hero, dense list.
5. **Single shadow tier** — Một boxShadow definition cho card-float, dùng nhất quán toàn site. Bỏ progressive elevation.
6. **Accessibility-first** — Primary CTA ≥48×48px mobile, focus 2px ink border, contrast AA, motion-reduce respect.
7. **Vietnamese copy preserved** — UI strings giữ nguyên, chỉ đổi visual language.

**Non-goals:**
- Không đổi business logic, route, API contract.
- Không đổi brand color sang đỏ Airbnb.
- Không build dark mode (Airbnb cũng không có dark mode public).
- Không refactor data layer hay state management.
- Không reflow URL hay slug.

## Architecture

### Token system flow

```mermaid
flowchart LR
  A[Airbnb DESIGN.md tokens] -->|adapt| B[VunVen tokens]
  B --> C[CSS Variables :root]
  B --> D[tailwind.config.ts]
  C --> E[globals.css base layer]
  D --> F[Utility classes]
  E --> G[Components]
  F --> G
  G --> H[Pages]
```

### Migration phases

```mermaid
gantt
  title Migration Phases
  dateFormat X
  axisFormat %s

  section Phase 1
  Tokens (CSS vars + tailwind config)  :p1, 0, 2
  section Phase 2
  UI Primitives (button, input, card, badge, icon-btn) :p2, after p1, 3
  section Phase 3
  Layout (Header, Footer, MobileBottomNav) :p3, after p2, 2
  section Phase 4a
  Bucket A (Marketing) :p4a, after p3, 3
  section Phase 4b
  Bucket B (Marketplace) :p4b, after p4a, 3
  section Phase 4c
  Bucket C (Dashboard) :p4c, after p4b, 3
  section Phase 4d
  Bucket D (Auth) :p4d, after p4c, 2
  section Phase 4e
  Bucket E (Landing) :p4e, after p4d, 2
  section Phase 5
  Cleanup vv-* legacy :p5, after p4e, 2
```

### Page bucket strategy

5 buckets, mỗi bucket có layout pattern chuẩn:

#### Bucket A — Marketing/Public (~17 routes)
`/`, `/about`, `/how-it-works`, `/partnership`, `/careers`, `/careers/[slug]`, `/press`, `/contact`, `/faq`, `/terms`, `/privacy`, `/blog`, `/blog/[slug]`, `/extension`, `/download`, `/guide`, `/community`, `/announcements`

**Layout:** TopNav → Hero (display-xl + search bar pill HOẶC value prop) → editorial bands 64px gap → Footer.

#### Bucket B — Marketplace/Discovery (~11 routes)
`/merchants`, `/merchants/[id]`, `/categories`, `/coupons`, `/platform-coupons`, `/deals/1k`, `/laz`, `/offers`, `/voucher`, `/share-deals`, `/c/[slug]`

**Layout:** TopNav with search-bar-pill in sticky → category-strip filter → 4-col property-card grid → footer.

#### Bucket C — User Dashboard (~13 routes)
`/dashboard`, `/transactions`, `/rewards`, `/saved`, `/notifications`, `/rank`, `/referral`, `/profile`, `/settings`, `/settings/devices`, `/settings/login-history`, `/settings/notifications`, `/settings/sessions`, `/wrapped`

**Layout:** TopNav → page h1 (display-lg) → balance-display-card (64px hạt gạo number) → 2-col content (left: list/feed; right: side-card stack: rank, referral CTA, recent activity) → footer.

#### Bucket D — Auth/Flow (~10 routes)
`/login`, `/register`, `/forgot-password`, `/payment`, `/payment/success`, `/payment/cancel`, `/withdraw`, `/nhap-don`, `/connect/messenger`, `/connect/telegram`

**Layout:** Centered single-column 480px max, white card on canvas, TopNav minimal (logo only), text-input stacked label, button-primary 48px full-width.

#### Bucket E — Specialized landing (~10 routes)
`/shopee-hat-gao`, `/nhan-hat-gao`, `/hat-gao-disclaimer`, `/doi-thuong`, `/welcome-extension`, `/partner-tool`, `/partner-tool/[slug]`, `/partner`, `/partner/dashboard`, `/partners`, `/partnership`

**Layout:** Hero band w/ value prop + display-xl + button-pill CTA → 3-col benefit grid → editorial bands → footer-light.

### Responsive strategy

Theo Airbnb breakpoints:

| Name | Width | Key changes |
|---|---|---|
| Mobile | <744 | Top nav: logo + 1 right cluster (avatar OR login). Product tabs hide → bottom nav. Search bar collapse → tappable pill. PropertyCard 1-up. Reservation card → sticky bottom bar. |
| Tablet | 744–1128 | Top nav with product tabs. PropertyCard 2-up. City grid 2–3 col. Reservation card sticky right rail narrower. |
| Desktop | 1128–1440 | Full top nav. PropertyCard 4-up. City grid 6-col. Listing detail 2-col. |
| Wide | >1440 | Content cap 1440px on listing/search, 1280 on editorial. |

**Tailwind screens (additive):** `tablet: 744px`, `desktop: 1128px`, `wide: 1440px` — giữ nguyên `sm/md/lg/xl/2xl` cho backward compat.

### Backward compatibility

- **Keep:** `--vv-orange`, `--vv-orange-hover`, `--vv-sprout`, `--vv-sprout-soft`, `--vv-paper`, `--vv-cream`, `--vv-soil`, `--vv-brown`, `--vv-muted`, `--vv-border` (alias) — vẫn được dùng trong components legacy chưa migrate.
- **Add new tokens (Airbnb-style):** `--vv-ink`, `--vv-body`, `--vv-text-muted`, `--vv-text-muted-soft`, `--vv-hairline`, `--vv-hairline-soft`, `--vv-border-strong`, `--vv-canvas`, `--vv-surface-soft`, `--vv-surface-strong`, `--vv-on-primary`, `--vv-legal-link`, `--vv-error`, `--vv-error-hover`, `--vv-scrim`, `--vv-shadow-card`.
- **Deprecate (mark TODO comment, remove in Phase 5):** `.vv-cookpad-page`, `.vv-page`, `.vv-rice-paper`, `.vv-terrace-card`, `.vv-terrace-mist`, `.vv-page-terrace`, `.vv-warm-panel`, `.vv-rewards-balance-card` (gradient), `.vv-card-shadow`, `.vv-lift-shadow`, `.vv-warm-shadow`, `.vv-field-lines`, `.vv-soft-panel`, `.vv-section-band`.
- **Migration guard:** giữ class deprecated nhưng đổi value cho match Airbnb spirit (e.g. `.vv-page { background: white; }`) → tránh break legacy page chưa migrate.

## Components and Interfaces

### Design tokens

#### Colors

| Token | Value | Source/Use |
|---|---|---|
| `primary` | `#f47b20` | VunVen Orange — single brand voltage cho primary CTA, search orb, hot badge |
| `primary-active` | `#d9600e` | Press state |
| `primary-disabled` | `#fcd9b8` | Pale tint |
| `ink` | `#222222` | Dominant text — headlines, body, primary nav |
| `body` | `#3f3f3f` | Long-form running text |
| `text-muted` | `#6a6a6a` | Sub-titles, inactive labels |
| `text-muted-soft` | `#929292` | Disabled link text |
| `hairline` | `#dddddd` | Default 1px border |
| `hairline-soft` | `#ebebeb` | Lighter divider |
| `border-strong` | `#c1c1c1` | Disabled outline button |
| `canvas` | `#ffffff` | Default page floor (KHÔNG dùng cream nữa) |
| `surface-soft` | `#f7f7f7` | Disabled fields, sub-nav hover |
| `surface-strong` | `#f2f2f2` | Icon button surface |
| `on-primary` | `#ffffff` | Text on cam CTA |
| `legal-link` | `#428bff` | Inline links inside legal copy |
| `error` | `#c13515` | Form validation error |
| `error-hover` | `#b32505` | Error link hover |
| `success` | `#2f8f61` | Approved transaction (cashback domain need) |
| `warning` | `#d9a441` | Pending state |
| `scrim` | `rgba(0,0,0,0.5)` | Modal backdrop |

#### Typography

Font family giữ nguyên **Google Sans** (đã có via `next/font/local`). Scale theo Airbnb:

| Token | Size | Weight | LH | LS | Use |
|---|---|---|---|---|---|
| `rating-display` | 64px | 700 | 1.1 | -1px | Số dư hạt gạo trên dashboard |
| `display-xl` | 28px | 700 | 1.43 | 0 | Hero h1 homepage |
| `display-lg` | 22px | 500 | 1.18 | -0.44px | Page h1 (merchants/[id], dashboard) |
| `display-md` | 21px | 700 | 1.43 | 0 | Section heads |
| `display-sm` | 20px | 600 | 1.20 | -0.18px | Sub-section |
| `title-md` | 16px | 600 | 1.25 | 0 | Card titles |
| `title-sm` | 16px | 500 | 1.25 | 0 | Footer column heads |
| `body-md` | 16px | 400 | 1.5 | 0 | Default body |
| `body-sm` | 14px | 400 | 1.43 | 0 | Card meta, dates, prices |
| `caption` | 14px | 500 | 1.29 | 0 | Search segment labels |
| `caption-sm` | 13px | 400 | 1.23 | 0 | Footer legal |
| `badge` | 11px | 600 | 1.18 | 0 | "HOT" badge |
| `micro-label` | 12px | 700 | 1.33 | 0 | Card amenity labels |
| `uppercase-tag` | 8px | 700 | 1.25 | 0.32px UC | "MỚI" tag |
| `button-md` | 16px | 500 | 1.25 | 0 | Primary CTA |
| `button-sm` | 14px | 500 | 1.29 | 0 | Pill buttons |
| `link` | 14px | 400 | 1.43 | 0 | Inline links |
| `nav-link` | 16px | 600 | 1.25 | 0 | Top nav labels |

#### Rounded
`xs: 4 · sm: 8 · md: 14 · lg: 20 · xl: 32 · full: 9999`

#### Spacing
`xxs: 2 · xs: 4 · sm: 8 · md: 12 · base: 16 · lg: 24 · xl: 32 · xxl: 48 · section: 64`

#### Elevation (single tier + flat)
- `card`: `rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0`
- `flat`: none

### CSS Variables — `frontend/src/styles/tokens.css` (NEW)

```css
:root {
  /* Brand */
  --vv-primary: #f47b20;
  --vv-primary-active: #d9600e;
  --vv-primary-disabled: #fcd9b8;
  --vv-on-primary: #ffffff;

  /* Text */
  --vv-ink: #222222;
  --vv-body: #3f3f3f;
  --vv-text-muted: #6a6a6a;
  --vv-text-muted-soft: #929292;

  /* Surface */
  --vv-canvas: #ffffff;
  --vv-surface-soft: #f7f7f7;
  --vv-surface-strong: #f2f2f2;
  --vv-surface-card: #ffffff;

  /* Hairlines */
  --vv-hairline: #dddddd;
  --vv-hairline-soft: #ebebeb;
  --vv-border-strong: #c1c1c1;

  /* Semantic */
  --vv-error: #c13515;
  --vv-error-hover: #b32505;
  --vv-success: #2f8f61;
  --vv-warning: #d9a441;
  --vv-legal-link: #428bff;
  --vv-scrim: rgba(0, 0, 0, 0.5);

  /* Elevation */
  --vv-shadow-card:
    rgba(0, 0, 0, 0.02) 0 0 0 1px,
    rgba(0, 0, 0, 0.04) 0 2px 6px 0,
    rgba(0, 0, 0, 0.1)  0 4px 8px 0;

  /* Rounded */
  --vv-rounded-xs: 4px;
  --vv-rounded-sm: 8px;
  --vv-rounded-md: 14px;
  --vv-rounded-lg: 20px;
  --vv-rounded-xl: 32px;
  --vv-rounded-full: 9999px;

  /* Spacing */
  --vv-space-xxs: 2px;
  --vv-space-xs: 4px;
  --vv-space-sm: 8px;
  --vv-space-md: 12px;
  --vv-space-base: 16px;
  --vv-space-lg: 24px;
  --vv-space-xl: 32px;
  --vv-space-xxl: 48px;
  --vv-space-section: 64px;

  /* Legacy aliases (Phase 5 cleanup) */
  --vv-orange: var(--vv-primary);
  --vv-orange-hover: var(--vv-primary-active);
  --vv-soil: var(--vv-ink);
  --vv-brown: var(--vv-body);
  --vv-muted: var(--vv-text-muted);
  --vv-paper: var(--vv-canvas);
  --vv-cream: var(--vv-canvas);
  --vv-rice: var(--vv-canvas);
  --vv-border: var(--vv-hairline);
  --vv-sprout: var(--vv-success);
  --vv-sprout-soft: #e8f4ed;
  --vv-straw: var(--vv-warning);
  --vv-clay: #ad4b2d;

  /* shadcn HSL */
  --background: 0 0% 100%;
  --foreground: 0 0% 13%;
  --card: 0 0% 100%;
  --card-foreground: 0 0% 13%;
  --popover: 0 0% 100%;
  --popover-foreground: 0 0% 13%;
  --primary: 25 91% 54%;
  --primary-foreground: 0 0% 100%;
  --secondary: 0 0% 96%;
  --secondary-foreground: 0 0% 13%;
  --muted: 0 0% 96%;
  --muted-foreground: 0 0% 42%;
  --accent: 0 0% 95%;
  --accent-foreground: 0 0% 13%;
  --destructive: 10 63% 42%;
  --destructive-foreground: 0 0% 100%;
  --border: 0 0% 87%;
  --input: 0 0% 87%;
  --ring: 25 91% 54%;
  --radius: 0.5rem;
}
```

### Tailwind config diff — `frontend/tailwind.config.ts`

```typescript
// extend.colors — additive
ink:               'var(--vv-ink)',
body:              'var(--vv-body)',
canvas:            'var(--vv-canvas)',
hairline:          'var(--vv-hairline)',
'hairline-soft':   'var(--vv-hairline-soft)',
'border-strong':   'var(--vv-border-strong)',
'surface-soft':    'var(--vv-surface-soft)',
'surface-strong':  'var(--vv-surface-strong)',
'on-primary':      'var(--vv-on-primary)',
scrim:             'var(--vv-scrim)',
'legal-link':      'var(--vv-legal-link)',

// extend.fontSize
'display-xl':     ['28px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '700' }],
'display-lg':     ['22px', { lineHeight: '1.18', letterSpacing: '-0.44px', fontWeight: '500' }],
'display-md':     ['21px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '700' }],
'display-sm':     ['20px', { lineHeight: '1.20', letterSpacing: '-0.18px', fontWeight: '600' }],
'rating-display': ['64px', { lineHeight: '1.1',  letterSpacing: '-1px',    fontWeight: '700' }],
'title-md':       ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '600' }],
'title-sm':       ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '500' }],
'body-md':        ['16px', { lineHeight: '1.5',  letterSpacing: '0',       fontWeight: '400' }],
'body-sm':        ['14px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '400' }],
'caption':        ['14px', { lineHeight: '1.29', letterSpacing: '0',       fontWeight: '500' }],
'caption-sm':     ['13px', { lineHeight: '1.23', letterSpacing: '0',       fontWeight: '400' }],
'badge':          ['11px', { lineHeight: '1.18', letterSpacing: '0',       fontWeight: '600' }],
'micro-label':    ['12px', { lineHeight: '1.33', letterSpacing: '0',       fontWeight: '700' }],
'uppercase-tag':  ['8px',  { lineHeight: '1.25', letterSpacing: '0.32px',  fontWeight: '700' }],
'button-md':      ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '500' }],
'button-sm':      ['14px', { lineHeight: '1.29', letterSpacing: '0',       fontWeight: '500' }],
'link':           ['14px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '400' }],
'nav-link':       ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '600' }],

// extend.borderRadius (override existing)
none: '0px',
xs:   '4px',
sm:   '8px',
md:   '14px',
lg:   '20px',
xl:   '32px',
full: '9999px',

// extend.boxShadow
card:        'rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0',
'card-rest': 'rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0',
flat:        'none',

// extend.screens (additive)
tablet:  '744px',
desktop: '1128px',
wide:    '1440px',
```

### Component library mapping

```mermaid
flowchart TD
  Tokens[Design Tokens] --> Primitives
  Primitives -->|use tokens| Button & Input & IconButton & Badge & NewTag
  Primitives --> Card[PropertyCard / ExperienceCard / HostCard]
  Primitives --> SearchBar[SearchBarPill + SearchOrb]
  Primitives --> Display[BalanceDisplay / RatingDisplay]
  Card & SearchBar & Display --> Pages
  Header[layout/Header] --> Pages
  Footer[layout/Footer] --> Pages
```

| Airbnb component | VunVen adaptation | File |
|---|---|---|
| `button-primary` | Primary CTA cam (Đăng ký, Rút gạo, Nhận thưởng) | `ui/button.tsx` |
| `button-secondary` | White + ink border (Hủy, Lưu) | `ui/button.tsx` |
| `button-tertiary-text` | Inline link button ("Xem thêm") | `ui/button.tsx` |
| `button-pill-rausch` | Pill primary cho banner | `ui/button.tsx` |
| `search-bar-pill` | Tìm merchant/deal/coupon 3 segments | `ui/search-bar-pill.tsx` (new) |
| `search-orb` | Circular cam search button 48×48 | inside `search-bar-pill` |
| `top-nav` | Header: Logo + 3 product tabs + right cluster | `layout/Header.tsx` rebuild |
| `new-tag` | "MỚI" badge | `ui/new-tag.tsx` (new) |
| `property-card` | Merchant / Deal / Coupon / Reward card | `ui/property-card.tsx` (new) |
| `experience-card` | Tall 4:5 card cho campaign/event | `ui/experience-card.tsx` (new) |
| `guest-favorite-badge` | "HOT" / "Bán chạy" floating pill | inside `property-card` |
| `rating-display-card` | Số dư hạt gạo 64px display | `ui/balance-display.tsx` (new) |
| `amenity-row` | Listing benefits row | `ui/amenity-row.tsx` (new) |
| `reviews-card` | Reviews từ user | `ui/reviews-card.tsx` (new) |
| `host-card` | Referral / Partner card | `ui/host-card.tsx` (new) |
| `reservation-card` | Withdraw / Redeem card sticky | `ui/reservation-card.tsx` (new) |
| `date-picker-day` | Date range filter | `ui/date-picker.tsx` (refine) |
| `text-input` | Form input 56px h, stacked label | `ui/text-input.tsx` (new) |
| `footer-light` | 3-column white footer | `layout/Footer.tsx` rebuild |
| `legal-band` | Bottom strip social + legal | inside `Footer.tsx` |
| `icon-button-circle` | Heart save, breadcrumb back | `ui/icon-button.tsx` (new) |

### Component pseudocode

#### `<Button>` — `ui/button.tsx`

```typescript
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0 " +
  "disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary:  "bg-vv-orange text-on-primary hover:bg-vv-orange-hover active:bg-vv-orange-hover " +
                  "disabled:bg-[var(--vv-primary-disabled)] disabled:text-on-primary",
        secondary:"bg-canvas text-ink border border-ink hover:bg-surface-soft active:bg-surface-strong",
        tertiary: "bg-transparent text-ink underline-offset-4 hover:underline",
        pill:     "bg-vv-orange text-on-primary rounded-full hover:bg-vv-orange-hover",
        ghost:    "hover:bg-surface-soft text-ink",
        outline:  "border border-hairline bg-canvas text-ink hover:bg-surface-soft",
        destructive: "bg-vv-error text-on-primary hover:bg-vv-error-hover",
      },
      size: {
        md:   "h-12 px-6 text-button-md rounded-sm",   // 48px primary CTA
        sm:   "h-10 px-5 text-button-sm rounded-sm",   // 40px
        xs:   "h-8 px-3 text-button-sm rounded-sm",
        pill: "h-10 px-5 text-button-sm rounded-full",
        icon: "h-12 w-12 rounded-full",
        'icon-sm': "h-8 w-8 rounded-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);
```

#### `<TextInput>` — `ui/text-input.tsx` (NEW)

```typescript
interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
}

// h-14 + rounded-sm + border-hairline
// Focus: border-2 border-ink (no glow, no ring)
// Error: border-vv-error
// Stacked label above (text-caption text-vv-textMuted)
// Helper/error: text-caption-sm below
```

#### `<IconButton>` — `ui/icon-button.tsx` (NEW)

```typescript
interface IconButtonProps {
  variant?: 'circle' | 'outline';   // circle = surface-strong fill; outline = canvas + hairline
  size?: 'sm' | 'md';                // sm=32, md=40
  active?: boolean;                  // primary fill (cam) for heart-save state
}
```

#### `<SearchBarPill>` — `ui/search-bar-pill.tsx` (NEW)

```typescript
interface Segment {
  label: string;        // "CỬA HÀNG", "DANH MỤC", "HẠT GẠO"
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
}
interface SearchBarPillProps {
  segments: Segment[];          // 2–3 segments
  onSearch: () => void;
  collapsed?: boolean;          // mobile: single tappable pill
  ariaLabel?: string;
}
// Desktop: rounded-full bg-canvas h-16 shadow-card border-hairline-soft
//   - segments separated by 1px hairline divider
//   - search-orb 48×48 cam at right
// Mobile collapsed: rounded-full bg-canvas h-14 shadow-card flex items-center
```

#### `<TopNav>` (Header) — `layout/Header.tsx` rebuild

```typescript
// Sections (left | center | right) within max-w-[1440px], h=80 desktop, h=64 mobile
// Left: <Logo /> Vunven SVG
// Center: 3 product tabs ("Nhận hạt gạo" / "Hũ mục tiêu" / "Cẩm nang") with optional NEW tag
// Right cluster:
//   - unauth: button-tertiary "Đăng nhập" + button-secondary "Đăng ký"
//   - auth:   <CoinChip /> + <UserAvatarMenu />
// Bottom: 1px hairline border
// On scroll: shadow-card applied (single tier toggle)
// Mobile (<744): hide product tabs (move to bottom nav) → only logo + back button + 1 right item

interface ProductTab {
  label: string;
  href: string;
  iconName: string;       // lucide icon
  isNew?: boolean;        // adds <NewTag />
}
const productTabs: ProductTab[] = [
  { label: 'Nhận hạt gạo', href: '/merchants',  iconName: 'sprout' },
  { label: 'Hũ mục tiêu',  href: '/rewards',    iconName: 'target' },
  { label: 'Cẩm nang',     href: '/blog',       iconName: 'book-open' },
];

// Active tab: text-ink + border-b-2 border-ink
// Inactive:   text-vv-textMuted hover:text-ink
```

#### `<PropertyCard>` (generic) — `ui/property-card.tsx` (NEW)

```typescript
interface PropertyCardProps {
  href: string;
  image: { src: string; alt: string };
  images?: { src: string; alt: string }[];      // optional carousel
  badge?: { label: string; variant: 'hot' | 'guestFav' | 'neutral' };
  title: string;                                // 16/600 line-clamp-2
  metaLines?: string[];                         // body-sm muted, max 2 lines
  rating?: { value: number; count?: number };
  priceLine?: { primary: string; secondary?: string };  // "8% hạt gạo" / "≤ 60.000/đơn"
  saved?: boolean;
  onSaveToggle?: () => void;
  aspectRatio?: 'square' | '4:5';               // default square (1:1)
}

// <Link href> wrapper
//   <div relative overflow-hidden rounded-md aspect-square bg-surface-soft>
//     <Image fill object-cover />
//     <Badge absolute top-3 left-3 />            // optional
//     <IconButton absolute top-3 right-3 active={saved} />
//   </div>
//   <div mt-3 space-y-1>
//     <h3 text-title-md text-ink line-clamp-2>{title}</h3>
//     metaLines map → <p text-body-sm text-vv-textMuted>
//     <p text-body-sm text-ink>{priceLine}</p>
//   </div>
```

#### `<BalanceDisplay>` — `ui/balance-display.tsx` (NEW)

```typescript
interface BalanceDisplayProps {
  amount: number;          // hạt gạo
  pendingAmount?: number;
  unit?: string;           // default 'hạt gạo'
}
// Pure typographic — no gradient (replaces .vv-rewards-balance-card)
// <div flex flex-col items-center text-center py-section>
//   <span text-rating-display text-ink tabular-nums>{amount.toLocaleString('vi-VN')}</span>
//   <p mt-2 text-display-sm text-ink>{unit}</p>
//   <p mt-1 text-body-sm text-vv-textMuted>+{pending} đang chờ duyệt</p>
// </div>
```

#### `<ReservationCard>` — `ui/reservation-card.tsx` (NEW)

```typescript
interface ReservationCardProps {
  priceLine: { value: string; sub?: string };       // "100.000 ₫" / "= 4.500 hạt gạo"
  fields?: React.ReactNode;                          // amount input, bank picker, date picker
  ctaLabel: string;                                  // "Rút hạt gạo"
  ctaDisabled?: boolean;
  onCta: () => void;
  feeBreakdown?: { label: string; value: string }[];
}
// Desktop: <aside sticky top-24 rounded-md border-hairline bg-canvas shadow-card p-6>
// Mobile: collapses to fixed bottom-0 inset-x-0 z-40 bg-canvas border-t border-hairline px-4 py-3 flex items-center justify-between (price + CTA)
```

#### `<HostCard>` — `ui/host-card.tsx` (NEW)

```typescript
// rounded-md border-hairline bg-canvas shadow-card p-6 flex flex-col items-center text-center gap-3
// avatar 64 + name (title-md) + badge (neutral) + stat (body-sm muted) + secondary CTA
```

#### `<Footer>` — `layout/Footer.tsx` rebuild

```typescript
// White surface — same as canvas (no contrast band)
// 3 columns desktop / 1 column mobile
// Each column: title-sm head + body-sm link rows
// Below: legal-band (caption-sm muted, 1 row inline) with social icons + © year + lang/currency picker
```

#### `<DatePickerDay>` — `ui/date-picker.tsx`

```typescript
// 40×40 circular cell
// default: bg-transparent text-ink
// selected: bg-ink text-on-primary rounded-full
// in range: bg-surface-soft (lozenge)
// disabled: text-vv-textMutedSoft
```

### File-level plan

**New files:**
- `frontend/src/styles/tokens.css`
- `frontend/src/components/ui/text-input.tsx`
- `frontend/src/components/ui/icon-button.tsx`
- `frontend/src/components/ui/new-tag.tsx`
- `frontend/src/components/ui/search-bar-pill.tsx`
- `frontend/src/components/ui/property-card.tsx`
- `frontend/src/components/ui/experience-card.tsx`
- `frontend/src/components/ui/balance-display.tsx`
- `frontend/src/components/ui/reservation-card.tsx`
- `frontend/src/components/ui/host-card.tsx`
- `frontend/src/components/ui/amenity-row.tsx`
- `frontend/src/components/ui/reviews-card.tsx`
- `frontend/src/components/ui/footer-column.tsx`

**Modified files (Phase 1–3):**
- `frontend/tailwind.config.ts` — extend tokens
- `frontend/src/styles/globals.css` — import tokens.css, neutralize legacy gradients
- `frontend/src/components/ui/button.tsx` — extend variants
- `frontend/src/components/ui/badge.tsx` — extend variants
- `frontend/src/components/ui/input.tsx` — alias TextInput
- `frontend/src/components/ui/card.tsx` — refresh radius/shadow
- `frontend/src/components/layout/Header.tsx` — full rebuild
- `frontend/src/components/layout/Footer.tsx` — full rebuild
- `frontend/src/components/layout/MobileBottomNav.tsx` — refresh tokens
- `frontend/src/components/layout/LayoutWrapper.tsx` — bg color tweak

**Modified files (Phase 4):** ~60 pages in `frontend/src/app/**/page.tsx`, incremental bucket-by-bucket.

**Test files (NEW):**
- `frontend/src/components/ui/__tests__/button.test.tsx`
- `frontend/src/components/ui/__tests__/property-card.test.tsx`
- `frontend/src/components/ui/__tests__/search-bar-pill.test.tsx`
- `frontend/src/components/ui/__tests__/balance-display.test.tsx`
- `frontend/scripts/check-design-tokens.ts` — design token integrity scanner

### Class naming convention

- **Primary approach:** Tailwind utilities (no custom class names) — match Airbnb modus.
- **Token utility classes via Tailwind extend:** `bg-canvas`, `text-ink`, `border-hairline`, `shadow-card`, `rounded-md`, `text-display-xl`...
- **Legacy `.vv-*` classes:** kept in `globals.css` as deprecated aliases, gradients neutralized to plain white. Code comment `/* @deprecated — Phase 5 cleanup */`.
- **Page-specific classes:** none. Compose utility classes inline.

### Accessibility requirements

| Requirement | Token / rule |
|---|---|
| Primary CTA touch target | min 48×48 (Button size=md → h-12) |
| Secondary CTA touch target | min 40×40 (Button size=sm → h-10) |
| Icon button touch target | visual 32–40, parent padding ensures 44+ tap area |
| Focus ring | 2px solid ink, no glow, no offset |
| Color contrast (text on canvas) | ink #222 on white = 14.6:1 ✓ |
| Color contrast (text-muted) | #6a6a6a on white = 4.91:1 ✓ AA |
| Color contrast (button-primary text) | white on #f47b20 ≈ 3.27:1 — verify weight ≥500 size ≥14pt |
| Motion | respect `prefers-reduced-motion: reduce` |
| Keyboard nav | all interactive via Tab, focus-visible only |
| ARIA | property-card heart `aria-label`, top-nav `role="navigation"`, search-bar-pill `role="searchbox"` |

### Performance considerations

- **Font:** `next/font/local` Google Sans woff2 (preload, swap). No external CDN.
- **Critical CSS:** `tokens.css` ~2KB inline-able.
- **Single shadow definition:** browsers paint optimized.
- **Property card image:** `next/image` với `sizes` matching grid breakpoints; lazy below fold.
- **Sticky header shadow toggle:** existing scroll listener kept, only toggle `shadow-card` class.
- **Mobile bottom bar:** `position: fixed` + `transform: translateZ(0)` GPU layer.
- **CSS containment:** `contain: layout paint` on property-card, balance-display.

## Data Models

Feature redesign này không thêm data model mới — chỉ refactor presentation layer. Tuy nhiên, các UI component mới cần các shape/interface sau:

### `DesignToken` (TypeScript)

```typescript
type ColorToken =
  | 'primary' | 'primary-active' | 'primary-disabled'
  | 'ink' | 'body' | 'text-muted' | 'text-muted-soft'
  | 'canvas' | 'surface-soft' | 'surface-strong'
  | 'hairline' | 'hairline-soft' | 'border-strong'
  | 'on-primary' | 'legal-link' | 'scrim'
  | 'error' | 'error-hover' | 'success' | 'warning';

type TypographyToken =
  | 'display-xl' | 'display-lg' | 'display-md' | 'display-sm'
  | 'rating-display'
  | 'title-md' | 'title-sm'
  | 'body-md' | 'body-sm'
  | 'caption' | 'caption-sm'
  | 'badge' | 'micro-label' | 'uppercase-tag'
  | 'button-md' | 'button-sm' | 'link' | 'nav-link';

type RoundedToken = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
type SpacingToken = 'xxs' | 'xs' | 'sm' | 'md' | 'base' | 'lg' | 'xl' | 'xxl' | 'section';
type ShadowToken = 'flat' | 'card';
type ScreenToken = 'mobile' | 'tablet' | 'desktop' | 'wide';
```

### `PropertyCard` data shape (used cho merchant / deal / coupon / reward)

```typescript
interface PropertyCardData {
  href: string;
  image: { src: string; alt: string };
  images?: { src: string; alt: string }[];
  badge?: {
    label: string;
    variant: 'hot' | 'guestFav' | 'neutral' | 'success' | 'pending' | 'error';
  };
  title: string;
  metaLines?: string[];
  rating?: { value: number; count?: number };
  priceLine?: { primary: string; secondary?: string };
  saved?: boolean;
  aspectRatio?: 'square' | '4:5';
}
```

### `SearchBarSegment`

```typescript
interface SearchBarSegment {
  key: string;
  label: string;          // uppercase short caption
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
}
```

### `ProductTab` (top nav)

```typescript
interface ProductTab {
  label: string;
  href: string;
  iconName: string;       // lucide-react icon name
  isNew?: boolean;
  matchPath?: (pathname: string) => boolean;
}
```

### `BalanceData`

```typescript
interface BalanceData {
  amount: number;             // hạt gạo (legacy backend field: coinBalance)
  pendingAmount?: number;
  totalEarned?: number;
  unit?: string;              // default 'hạt gạo'
}
```

## Error Handling

### Visual regression on legacy pages

**Risk:** Phase 1 thay đổi tokens có thể vỡ visual page chưa migrate.
**Handling:**
- Phase 1 keeps `--vv-*` legacy aliases as alias to new Airbnb tokens (e.g. `--vv-orange = var(--vv-primary)`). Existing class `vv-primary-cta` continues working.
- Phase 1 NEUTRALIZES (không xóa) gradient utility classes như `.vv-page`, `.vv-cookpad-page` → đổi thành plain white background. Layout vẫn render, chỉ bớt visual noise.
- Each phase = 1 PR with screenshot diff against staging baseline. Reviewer approves before merge.
- Feature flag (env var `NEXT_PUBLIC_AIRBNB_REDESIGN`) optional — gate new Header/Footer behind flag during Phase 3. Default `true` after QA.

### Color contrast failure on `bg-vv-orange` text

**Risk:** white text 16/500 trên `#f47b20` cho ratio ≈3.27:1, borderline AA cho non-large text.
**Handling:**
- Run automated contrast check trong Phase 2 với tool `axe` hoặc manual check qua Chrome DevTools.
- Nếu fail: darken primary token sang `#e26c14` (HSL 23 84% 48%) → ratio ≈3.95:1 vẫn cảm giác cam VunVen.
- Decision documented in Phase 2 implementation notes; design.md updated post-fact.

### Vietnamese copy length overflow

**Risk:** Vietnamese strings dài hơn English (e.g. "Đăng ký nhận hạt gạo từ Shopee" 30 chars), có thể overflow card title 1 line.
**Handling:**
- All `text-title-md` trong PropertyCard có `line-clamp-2` (giới hạn 2 dòng + ellipsis).
- Button labels test với longest VN string trong design review (Phase 2 component test).
- Search-bar-pill segment label là uppercase short caption (3–8 chars: "CỬA HÀNG", "HẠT GẠO") — đủ ngắn.

### Mobile bottom-bar conflict với reservation sticky

**Risk:** Mobile: vừa có bottom-nav (z-30) vừa có reservation sticky bottom bar (z-40) trên `/withdraw` — overlap.
**Handling:**
- Z-index hierarchy: header z-50, reservation-bottom z-40, mobile-bottom-nav z-30.
- Trên page có `<ReservationCard>` mobile mode: hide MobileBottomNav (CSS rule `[data-has-reservation-bar] .mobile-bottom-nav { display: none }`) hoặc add 60px bottom padding cho reservation bar tránh chồng nav.
- Implementation choice: hide MobileBottomNav (cleaner UX).

### Performance regression từ image-heavy property cards

**Risk:** 4-col grid với 24 cards = 24 ảnh request → LCP regression.
**Handling:**
- `next/image` với `sizes="(max-width: 744px) 100vw, (max-width: 1128px) 50vw, 25vw"`.
- Lazy load all but first 4 cards (`priority` only on first row).
- Preconnect to `cdn.vunven.vn` (existing).
- Use AVIF/WebP format via Next.js Image Optimization API.

### Backward-compat token break

**Risk:** Component nào đó vẫn ref `var(--vv-cream)` sau Phase 5 cleanup.
**Handling:**
- `scripts/check-design-tokens.ts` trong Phase 5 quét toàn bộ `frontend/src/` cho any `var(--vv-cream|rice|paper|clay|straw|brown|soil)` references.
- If found: either replace với new token equivalent, hoặc delay removal of that legacy alias 1 phase.

## Testing Strategy

### Unit tests (Vitest + React Testing Library)

**Component-level tests:**
- `button.test.tsx`: render all variants × all sizes, assert classNames present, assert focus ring on `Tab` keypress, assert disabled state.
- `text-input.test.tsx`: assert label/error/helper rendering, focus border switches to ink, error border switches to vv-error.
- `property-card.test.tsx`: render with all prop combinations; assert image alt; click heart toggles `onSaveToggle`; truncation `line-clamp-2`.
- `search-bar-pill.test.tsx`: render N segments; click segment focuses input; click search-orb fires `onSearch`; collapsed mode renders single button.
- `balance-display.test.tsx`: render number formats correctly with `vi-VN` locale; pendingAmount conditional render.

### Integration tests (Playwright or component-level)

- Header navigation: render `<Header>`, click each product tab, assert URL changes, assert active underline class.
- Footer: render `<Footer>`, assert all links present, assert social icons clickable.
- Auth flow page (`/login`): TextInput + Button render correctly, focus state, error state when invalid.

### Visual regression (Playwright + Percy or built-in Playwright snapshot)

- Snapshot per bucket per breakpoint:
  - Bucket A: `/`, `/blog/[slug]`, `/about`, `/extension`
  - Bucket B: `/merchants`, `/merchants/[id]`, `/coupons`
  - Bucket C: `/dashboard`, `/transactions`, `/profile`
  - Bucket D: `/login`, `/withdraw`
  - Bucket E: `/shopee-hat-gao`, `/partner-tool`
- Breakpoints: 375 (mobile), 768 (tablet), 1280 (desktop), 1600 (wide)
- Store baseline before Phase 4; compare each subsequent phase commit.

### Token integrity test (custom script — Property-Based Test surrogate)

`frontend/scripts/check-design-tokens.ts`:
- Recursively scan `frontend/src/**/*.{tsx,ts}` (exclude `__tests__`, `node_modules`).
- Regex match `#[0-9a-fA-F]{3,8}` and `rgb(`/`rgba(` literals.
- Allowlist: brand SVG color values, animata effect colors documented in allowlist.
- Fail script if forbidden literal found.
- Run as `npm run lint:tokens` and on CI.

### PBT-style invariants (manual + scripted)

Mỗi property là invariant kiểm chứng được:

#### P1 — Token Color Integrity
**Property:** Mọi giá trị màu trong JSX className hoặc inline style PHẢI thuộc tập token color.
**Test:** `check-design-tokens.ts` scan hex literals.

#### P2 — Radius Integrity
**Property:** Mọi `border-radius` interactive element ∈ `{xs:4, sm:8, md:14, lg:20, xl:32, full:9999}`.
**Test:** lint script check `rounded-[Npx]` arbitrary radii.

#### P3 — Spacing Integrity
**Property:** Padding/margin tokens ∈ spacing scale.
**Test:** quét `p-[Npx]`, `m-[Npx]`, `gap-[Npx]` arbitrary.

#### P4 — Touch Target Minimum
**Property:** `<Button variant="primary">` PHẢI có `h-12` (48px) hoặc parent đảm bảo 44×44.
**Test:** integration test render representative pages, measure rect.

#### P5 — Single Shadow Tier
**Property:** Mọi shadow class ∈ `{shadow-none, shadow-card, shadow-flat}`.
**Test:** lint grep `shadow-[a-z]+` không phải allowed set.

#### P6 — Brand Color Sparsity
**Property:** 1 page render → element có `bg-vv-orange` ≤ 3.
**Test:** snapshot test count classnames `bg-vv-orange`.

#### P7 — Nav Consistency
**Property:** Mỗi page Bucket A/B/C có 1 `<header>` và 1 `<footer>` landmark.
**Test:** smoke test render each route.

#### P8 — Typography Token Use
**Property:** Mọi `text-*` size class ∈ defined aliases. Không `text-[20px]` arbitrary.
**Test:** lint script.

#### P9 — Vietnamese Copy Preservation
**Property:** Sau migration, user-visible strings (tiếng Việt) trên mỗi page bằng 100% trước migration.
**Test:** snapshot text content; compare pre/post.

#### P10 — Backward Compat — vv-orange survival
**Property:** Token `--vv-orange` resolved to `#f47b20`.
**Test:** computed style assertion in component test.

### CI integration

- `npm run lint:tokens` runs on PR.
- Visual regression Playwright runs on PR (manual approve drift).
- Unit + integration tests run on PR (block merge if fail).
- Build (`npm run build`) checks TypeScript compile.

## Correctness Properties

### Property 1: Token Color Integrity
For every JSX className or inline style in the codebase, every color literal MUST be one of the defined design tokens. Hex literals outside the token set are forbidden.

**Validates: Requirements 1.1, 1.2, 1.7, 1.14, 14.1, 14.2, 15.2**

### Property 2: Radius Integrity
For every interactive element (button, input, card, badge, icon-button), `border-radius` MUST be ∈ {xs:4, sm:8, md:14, lg:20, xl:32, full:9999}. Arbitrary `rounded-[Npx]` values are forbidden.

**Validates: Requirements 1.3, 1.9, 2.4, 2.8, 3.2**

### Property 3: Spacing Integrity
For every padding/margin/gap utility, the value MUST be ∈ spacing scale {xxs, xs, sm, md, base, lg, xl, xxl, section}. Arbitrary `p-[Npx]`, `m-[Npx]`, `gap-[Npx]` are forbidden.

**Validates: Requirements 1.4, 3.6, 5.6**

### Property 4: Touch Target Minimum
For every `<Button variant="primary">` rendered, the computed height MUST be ≥ 48px on mobile breakpoints (or parent padding ensures 44×44 tap area).

**Validates: Requirements 2.4, 2.12, 12.1, 15.6**

### Property 5: Single Shadow Tier
For every UI element, the box-shadow MUST be one of `{shadow-none, shadow-card, shadow-flat}`. Other shadow classes are forbidden.

**Validates: Requirements 1.5, 1.10, 13.6**

### Property 6: Brand Color Sparsity
For any single page render, the count of elements with `bg-vv-orange` (or equivalent primary fill) MUST be ≤ 3.

**Validates: Requirements 4.3, 6.2, 10.3**

### Property 7: Nav Consistency
For every page in Bucket A, B, or C, the rendered DOM MUST contain exactly one `<header>` landmark and one `<footer>` landmark.

**Validates: Requirements 4.6, 5.1, 6.5, 7.1, 8.1, 12.8**

### Property 8: Typography Token Use
For every `text-*` size class in JSX, the size MUST be one of the defined aliases (display-xl, body-md, etc). Arbitrary `text-[Npx]` is forbidden.

**Validates: Requirements 1.8, 3.5, 3.8, 6.2, 8.1**

### Property 9: Vietnamese Copy Preservation
For every page, the set of user-visible text strings post-migration MUST equal the set pre-migration (no string drop, no untranslated EN added).

**Validates: Requirements 4.7, 6.5, 8.1**

### Property 10: Backward Compatibility — vv-orange Survival
The CSS custom property `--vv-orange` MUST resolve to `#f47b20` at all times during and after migration.

**Validates: Requirements 1.6, 14.1, 14.2, 14.3, 14.4**

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Visual regression on 60+ pages | Phase rollout, screenshot diff per bucket, ability to toggle legacy tokens via feature flag |
| Brand voice mismatch (cam vs đỏ) | Keep cam #f47b20 as primary, only adopt Airbnb structural patterns |
| Existing utility classes (`vv-*`) widespread | Phase 1 keeps them aliased; Phase 5 only after full migration |
| Mobile bottom bar conflict với sticky reservation card | Z-index hierarchy + hide MobileBottomNav on `[data-has-reservation-bar]` page |
| Performance regression image-heavy property cards | `next/image` `sizes`, lazy below fold, `priority` only first row |
| Vietnamese copy length on compact tokens | `line-clamp-2` on card titles, test longest VN strings |
| Color contrast on cam button text | Verify ≥3:1 in Phase 2; darken to `#e26c14` if fail |

## Open Questions

- [ ] Có cần icon SVG sprite mới (32px illustrated) cho 3 product tabs không, hay dùng lucide-react existing? — **Recommendation:** dùng lucide-react.
- [ ] Date range picker giữ react-day-picker hay swap? — **Recommendation:** keep, chỉ override styling.
- [ ] Giữ animations `marquee`, `bounce-subtle`, `wiggle` từ tailwind hiện tại không? — **Recommendation:** keep `marquee`, remove `wiggle`/`bounce-subtle`.
- [ ] Brand color `#f47b20` có đủ contrast cho text trắng `font-weight 500 size-md (16px)`? Calculated 3.27:1 — borderline AA. — **Action:** test Phase 2, decide darken or keep.
