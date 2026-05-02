# Task: Shopee Affiliate Leaderboard — Admin Chrome Extension + Backend API + Research Database

## Mục tiêu
Tạo Chrome Extension **riêng cho admin** (`chrome-extension-admin/`), chạy trên `affiliate.shopee.vn`, gọi Shopee GraphQL API trong browser context (same-origin, bypass anti-bot), parse data, gửi về backend NestJS tại `api.vunven.vn`, lưu vào PostgreSQL với schema tối ưu cho **nghiên cứu thị trường dài hạn**.

**QUAN TRỌNG:** Dự án đã có `chrome-extension/` cho **người dùng** (cashback tracking). Extension mới này TÁCH BIỆT HOÀN TOÀN — thư mục riêng, manifest riêng, không dùng chung code, không ảnh hưởng extension user.

---

## Bối cảnh kỹ thuật

### Tại sao cần Chrome Extension riêng?
- Shopee Affiliate Leaderboard API chỉ hoạt động trong browser context (same-origin fetch)
- curl/axios bên ngoài bị 403/418 (thiếu HttpOnly cookies + anti-bot headers)
- Puppeteer headless bị detect → redirect verify/traffic/error
- Chrome Extension content script trên `affiliate.shopee.vn` → gọi fetch giống F12 Console → HOẠT ĐỘNG
- Đây là tool **admin nội bộ**, không publish Chrome Web Store

### Dự án hiện tại
- **Backend:** NestJS + TypeORM + PostgreSQL (port 3000, `api.vunven.vn`)
- **Auth:** JWT cookie `tv_at` (cross-subdomain, HttpOnly), guards: `JwtAuthGuard`, `AdminGuard`
- **Shopee module có sẵn:** `backend/src/modules/shopee/` (8 sub-services, link generation, order sync)
- **Extension module có sẵn:** `backend/src/modules/extension/` (cho user extension)
- **Extension user có sẵn:** `chrome-extension/` — KHÔNG CHẠM VÀO

---

## Phần 1: Database — Schema cho nghiên cứu thị trường

### Triết lý thiết kế
- **Lưu TẤT CẢ**: raw response + parsed data + analytics computed
- **Normalized tables**: không chỉ JSONB — tách product, shop ra bảng riêng để query SQL trực tiếp
- **Time-series tracking**: theo dõi mỗi sản phẩm qua nhiều snapshot → trend giá, trend bán, trend HH
- **Không xóa data**: soft delete, giữ lại mọi thứ cho phân tích lịch sử

### 5 bảng chính

#### Bảng 1: `shopee_lb_snapshots` — Mỗi lần crawl

```sql
CREATE TABLE shopee_lb_snapshots (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Filters khi crawl
  leaderboard_type VARCHAR(50) NOT NULL,  -- 'BestSelling' | 'Trending'
  time_window VARCHAR(50) NOT NULL,       -- 'Daily' | '7Day' | '30Day'
  channel VARCHAR(50) NOT NULL DEFAULT 'All',
  category_id VARCHAR(20),                -- null = tất cả
  category_name VARCHAR(100),
  
  -- Metadata
  total_offers INT NOT NULL,
  raw_response JSONB,                     -- Lưu NGUYÊN response Shopee (để re-process sau)
  analytics JSONB,                        -- Computed analytics summary
  source VARCHAR(50) DEFAULT 'chrome_extension_admin',
  submitted_by UUID REFERENCES users(id),
  
  -- Timestamps
  crawled_at TIMESTAMP NOT NULL DEFAULT NOW(),  -- Thời điểm crawl thực tế
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_snap_type ON shopee_lb_snapshots(leaderboard_type, time_window, crawled_at DESC);
CREATE INDEX idx_lb_snap_date ON shopee_lb_snapshots(crawled_at DESC);
CREATE INDEX idx_lb_snap_cat ON shopee_lb_snapshots(category_id, crawled_at DESC);
```

#### Bảng 2: `shopee_lb_products` — Mỗi sản phẩm trong mỗi snapshot

```sql
-- Bảng LỚN NHẤT — mỗi snapshot 100 rows, mỗi ngày crawl 6-12 lần = 600-1200 rows/ngày
CREATE TABLE shopee_lb_products (
  id BIGSERIAL PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES shopee_lb_snapshots(id) ON DELETE CASCADE,
  
  -- Shopee IDs
  item_id VARCHAR(30) NOT NULL,
  shop_id VARCHAR(30) NOT NULL,
  
  -- Vị trí trong leaderboard
  rank_position INT NOT NULL,             -- 1, 2, 3... (thứ tự trong response)
  
  -- Product info
  name TEXT NOT NULL,
  brand VARCHAR(200),
  category_id VARCHAR(20),
  image_url TEXT,
  product_link TEXT,
  affiliate_link TEXT,
  
  -- Giá (đã convert, đơn vị VNĐ)
  price BIGINT,                           -- Giá hiện tại
  price_min BIGINT,
  price_max BIGINT,
  price_original BIGINT,                  -- Giá gốc
  discount_percent INT DEFAULT 0,
  
  -- Doanh số
  sold_period INT DEFAULT 0,              -- Bán trong kỳ leaderboard
  sold_historical INT DEFAULT 0,          -- Tổng lịch sử
  sold_historical_text VARCHAR(20),       -- "5k+", "100k+"
  
  -- Hoa hồng
  commission_seller VARCHAR(20),          -- "8%"
  commission_seller_pct DECIMAL(5,2),     -- 8.00 (parsed number để query)
  commission_default VARCHAR(20),         -- "12,5%"
  commission_default_pct DECIMAL(5,2),    -- 12.50
  commission_max VARCHAR(20),
  commission_campaign_rate VARCHAR(20),   -- Từ invitedCampaignOfferCard
  commission_campaign_higher BOOLEAN DEFAULT false,
  commission_protected BOOLEAN DEFAULT false,
  commission_protected_until BIGINT,      -- Unix timestamp
  commission_decreasing BOOLEAN DEFAULT false,
  commission_decreasing_to VARCHAR(20),
  
  -- Rating
  rating_star DECIMAL(4,2),               -- 4.93
  rating_total INT DEFAULT 0,
  rating_1star INT DEFAULT 0,
  rating_2star INT DEFAULT 0,
  rating_3star INT DEFAULT 0,
  rating_4star INT DEFAULT 0,
  rating_5star INT DEFAULT 0,
  rating_with_image INT DEFAULT 0,
  rating_with_text INT DEFAULT 0,
  
  -- Inventory
  stock INT DEFAULT 0,
  variant_count INT DEFAULT 0,
  
  -- Shop info (denormalized cho query nhanh)
  shop_name VARCHAR(200),
  shop_rating DECIMAL(4,2),
  shop_location VARCHAR(100),
  shop_is_official BOOLEAN DEFAULT false,
  shop_is_verified BOOLEAN DEFAULT false,
  
  -- Features (boolean flags để WHERE clause)
  is_free_sample BOOLEAN DEFAULT false,
  is_flash_sale BOOLEAN DEFAULT false,
  has_free_shipping BOOLEAN DEFAULT false,
  has_video BOOLEAN DEFAULT false,
  has_cod BOOLEAN DEFAULT false,
  has_voucher BOOLEAN DEFAULT false,
  voucher_code VARCHAR(50),
  voucher_label VARCHAR(100),
  has_bundle_deal BOOLEAN DEFAULT false,
  bundle_deal_label VARCHAR(200),
  has_addon_deal BOOLEAN DEFAULT false,
  addon_deal_label VARCHAR(200),
  
  -- Metadata
  product_created_at BIGINT,              -- ctime từ Shopee (Unix timestamp)
  product_age_days INT,                   -- Tuổi tính tại thời điểm crawl
  liked_count INT DEFAULT 0,
  comment_count INT DEFAULT 0,
  
  -- Computed
  est_revenue BIGINT DEFAULT 0,           -- price × sold_period × commission% (VNĐ)
  
  -- Raw (backup)
  raw_offer JSONB,                        -- Raw offer object từ Shopee
  
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes cho research queries
CREATE INDEX idx_lb_prod_snapshot ON shopee_lb_products(snapshot_id);
CREATE INDEX idx_lb_prod_item ON shopee_lb_products(item_id, created_at DESC);
CREATE INDEX idx_lb_prod_shop ON shopee_lb_products(shop_id, created_at DESC);
CREATE INDEX idx_lb_prod_rank ON shopee_lb_products(snapshot_id, rank_position);
CREATE INDEX idx_lb_prod_sold ON shopee_lb_products(sold_period DESC);
CREATE INDEX idx_lb_prod_price ON shopee_lb_products(price);
CREATE INDEX idx_lb_prod_commission ON shopee_lb_products(commission_seller_pct DESC);
CREATE INDEX idx_lb_prod_revenue ON shopee_lb_products(est_revenue DESC);
CREATE INDEX idx_lb_prod_category ON shopee_lb_products(category_id, created_at DESC);
CREATE INDEX idx_lb_prod_location ON shopee_lb_products(shop_location);
CREATE INDEX idx_lb_prod_official ON shopee_lb_products(shop_is_official) WHERE shop_is_official = true;
CREATE INDEX idx_lb_prod_flash ON shopee_lb_products(is_flash_sale) WHERE is_flash_sale = true;
CREATE INDEX idx_lb_prod_date ON shopee_lb_products(created_at DESC);
```

#### Bảng 3: `shopee_lb_shops` — Aggregated shop data

```sql
-- Tự động upsert mỗi khi crawl — theo dõi shop qua thời gian
CREATE TABLE shopee_lb_shops (
  id SERIAL PRIMARY KEY,
  shop_id VARCHAR(30) NOT NULL UNIQUE,
  shop_name VARCHAR(200),
  shop_location VARCHAR(100),
  is_official BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  
  -- Aggregated stats (cập nhật mỗi lần crawl)
  total_appearances INT DEFAULT 0,        -- Số lần xuất hiện trên leaderboard
  total_products_seen INT DEFAULT 0,      -- Số SP khác nhau đã thấy
  avg_rating DECIMAL(4,2),
  last_rating DECIMAL(4,2),
  
  -- Timestamps
  first_seen_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_shop_id ON shopee_lb_shops(shop_id);
CREATE INDEX idx_lb_shop_appearances ON shopee_lb_shops(total_appearances DESC);
CREATE INDEX idx_lb_shop_location ON shopee_lb_shops(shop_location);
```

#### Bảng 4: `shopee_lb_product_tracking` — Theo dõi SP qua thời gian

```sql
-- Mỗi SP unique, cập nhật stats mỗi lần xuất hiện trên leaderboard
CREATE TABLE shopee_lb_product_tracking (
  id SERIAL PRIMARY KEY,
  item_id VARCHAR(30) NOT NULL UNIQUE,
  shop_id VARCHAR(30) NOT NULL,
  name TEXT,
  brand VARCHAR(200),
  
  -- Price tracking
  current_price BIGINT,
  lowest_price BIGINT,                    -- Giá thấp nhất từng thấy
  highest_price BIGINT,                   -- Giá cao nhất từng thấy
  price_history JSONB DEFAULT '[]',       -- [{date, price, discount}]
  
  -- Sales tracking
  current_sold_period INT DEFAULT 0,
  max_sold_period INT DEFAULT 0,          -- Kỳ bán cao nhất
  sold_history JSONB DEFAULT '[]',        -- [{date, sold, timeWindow}]
  
  -- Commission tracking
  current_commission VARCHAR(20),
  commission_history JSONB DEFAULT '[]',  -- [{date, seller, default}]
  
  -- Rank tracking
  best_rank INT,                          -- Hạng cao nhất (1 = best)
  rank_history JSONB DEFAULT '[]',        -- [{date, rank, type, timeWindow}]
  
  -- Leaderboard appearances
  total_appearances INT DEFAULT 0,
  appearances_best_selling INT DEFAULT 0,
  appearances_trending INT DEFAULT 0,
  streak_days INT DEFAULT 0,              -- Số ngày liên tục xuất hiện
  
  -- Timestamps
  first_seen_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_track_item ON shopee_lb_product_tracking(item_id);
CREATE INDEX idx_lb_track_shop ON shopee_lb_product_tracking(shop_id);
CREATE INDEX idx_lb_track_appearances ON shopee_lb_product_tracking(total_appearances DESC);
CREATE INDEX idx_lb_track_streak ON shopee_lb_product_tracking(streak_days DESC);
CREATE INDEX idx_lb_track_last_seen ON shopee_lb_product_tracking(last_seen_at DESC);
```

#### Bảng 5: `shopee_lb_daily_summary` — Tổng hợp hàng ngày

```sql
-- Mỗi ngày 1 row per (type + timeWindow + category) — cho dashboard trend
CREATE TABLE shopee_lb_daily_summary (
  id SERIAL PRIMARY KEY,
  summary_date DATE NOT NULL,
  leaderboard_type VARCHAR(50) NOT NULL,
  time_window VARCHAR(50) NOT NULL,
  channel VARCHAR(50) DEFAULT 'All',
  category_id VARCHAR(20),
  
  -- KPIs of the day
  total_products INT,
  total_sold BIGINT,
  avg_price BIGINT,
  median_price BIGINT,
  avg_rating DECIMAL(4,2),
  avg_commission_seller DECIMAL(5,2),
  avg_commission_default DECIMAL(5,2),
  avg_discount DECIMAL(5,2),
  
  -- Counts
  official_shop_count INT DEFAULT 0,
  verified_shop_count INT DEFAULT 0,
  flash_sale_count INT DEFAULT 0,
  free_shipping_count INT DEFAULT 0,
  video_count INT DEFAULT 0,
  voucher_count INT DEFAULT 0,
  free_sample_count INT DEFAULT 0,
  
  -- Top items snapshot
  top_item_id VARCHAR(30),                -- #1 product
  top_item_name TEXT,
  top_item_sold INT,
  
  -- Distributions (for charts)
  commission_distribution JSONB,           -- {"8%": 15, "10%": 8}
  price_distribution JSONB,                -- {"0-50k": 5, "50-100k": 12}
  location_distribution JSONB,             -- {"TP. HCM": 40, "Hà Nội": 25}
  discount_distribution JSONB,
  
  -- Changes from previous day
  new_products_count INT DEFAULT 0,        -- SP mới so với hôm trước
  removed_products_count INT DEFAULT 0,    -- SP mất so với hôm trước
  
  snapshot_id UUID REFERENCES shopee_lb_snapshots(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  UNIQUE(summary_date, leaderboard_type, time_window, channel, category_id)
);

CREATE INDEX idx_lb_daily_date ON shopee_lb_daily_summary(summary_date DESC);
CREATE INDEX idx_lb_daily_type ON shopee_lb_daily_summary(leaderboard_type, time_window, summary_date DESC);
```

### Ví dụ Research Queries

```sql
-- 1. SP nào xuất hiện trên leaderboard liên tục nhất? (best sellers bền vững)
SELECT item_id, name, total_appearances, streak_days, best_rank, current_price
FROM shopee_lb_product_tracking
ORDER BY streak_days DESC, total_appearances DESC
LIMIT 20;

-- 2. Trend giá trung bình theo ngày (thị trường đang tăng hay giảm?)
SELECT summary_date, avg_price, avg_discount, total_sold
FROM shopee_lb_daily_summary
WHERE leaderboard_type = 'BestSelling' AND time_window = '30Day' AND category_id IS NULL
ORDER BY summary_date DESC
LIMIT 30;

-- 3. Shop nào chiếm lĩnh leaderboard nhiều nhất?
SELECT s.shop_name, s.shop_location, s.is_official, s.total_appearances,
       COUNT(DISTINCT p.item_id) as unique_products
FROM shopee_lb_shops s
JOIN shopee_lb_products p ON p.shop_id = s.shop_id
GROUP BY s.id
ORDER BY s.total_appearances DESC
LIMIT 20;

-- 4. SP nào vừa xuất hiện lần đầu trên leaderboard? (trending mới)
SELECT item_id, name, current_price, current_sold_period, current_commission
FROM shopee_lb_product_tracking
WHERE first_seen_at > NOW() - INTERVAL '24 hours'
ORDER BY current_sold_period DESC;

-- 5. Hoa hồng trung bình đang tăng hay giảm?
SELECT summary_date, avg_commission_seller, avg_commission_default
FROM shopee_lb_daily_summary
WHERE leaderboard_type = 'BestSelling' AND time_window = '30Day'
ORDER BY summary_date DESC
LIMIT 60;

-- 6. Khu vực nào bán chạy nhất theo thời gian?
SELECT summary_date, location_distribution
FROM shopee_lb_daily_summary
WHERE leaderboard_type = 'BestSelling'
ORDER BY summary_date DESC
LIMIT 30;

-- 7. SP có giá giảm mạnh nhất so với lần trước?
WITH latest AS (
  SELECT DISTINCT ON (item_id) item_id, price, discount_percent, snapshot_id
  FROM shopee_lb_products
  ORDER BY item_id, created_at DESC
),
previous AS (
  SELECT DISTINCT ON (item_id) item_id, price as prev_price
  FROM shopee_lb_products
  WHERE created_at < (SELECT MIN(created_at) FROM latest)
  ORDER BY item_id, created_at DESC
)
SELECT l.item_id, l.price, p.prev_price,
       ROUND((p.prev_price - l.price)::numeric / p.prev_price * 100, 1) as price_drop_pct
FROM latest l JOIN previous p ON l.item_id = p.item_id
WHERE l.price < p.prev_price
ORDER BY price_drop_pct DESC
LIMIT 20;

-- 8. Doanh thu ước tính top SP (giá × bán × HH%)
SELECT name, shop_name, price, sold_period, commission_seller_pct, est_revenue,
       shop_location, is_flash_sale, has_free_shipping
FROM shopee_lb_products
WHERE snapshot_id = (SELECT id FROM shopee_lb_snapshots ORDER BY crawled_at DESC LIMIT 1)
ORDER BY est_revenue DESC
LIMIT 20;
```

---

## Phần 2: Backend — NestJS Module

### Tạo `backend/src/modules/shopee-leaderboard/`

```
shopee-leaderboard/
├── shopee-leaderboard.module.ts
├── shopee-leaderboard.controller.ts
├── shopee-leaderboard.service.ts
├── shopee-leaderboard-analytics.service.ts   # Analytics + daily summary
├── entities/
│   ├── shopee-lb-snapshot.entity.ts
│   ├── shopee-lb-product.entity.ts
│   ├── shopee-lb-shop.entity.ts
│   ├── shopee-lb-product-tracking.entity.ts
│   └── shopee-lb-daily-summary.entity.ts
└── dto/
    ├── submit-leaderboard.dto.ts
    └── query-leaderboard.dto.ts
```

### Controller Endpoints

```typescript
@Controller('shopee-leaderboard')
@UseGuards(JwtAuthGuard, AdminGuard)
class ShopeeLeaderboardController {

  // Extension gửi data crawl được
  @Post('submit')
  async submit(@Body() dto: SubmitLeaderboardDto, @CurrentUser() user: User)
  // → Lưu snapshot + insert products + upsert shops + upsert tracking + compute analytics + update daily summary

  // Lấy snapshot mới nhất
  @Get('latest')
  async getLatest(@Query() query: QueryLeaderboardDto)

  // Lịch sử snapshots
  @Get('history')
  async getHistory(@Query() query: QueryLeaderboardDto)

  // Analytics computed từ snapshot mới nhất
  @Get('analytics')
  async getAnalytics(@Query() query: QueryLeaderboardDto)

  // So sánh 2 snapshots
  @Get('compare')
  async compare(@Query('id1') id1: string, @Query('id2') id2: string)

  // === RESEARCH ENDPOINTS ===

  // Trend data cho charts (daily summaries)
  @Get('trends')
  async getTrends(@Query() query: { days?: number, type?: string, timeWindow?: string })
  // → Trả daily_summary data cho N ngày gần nhất

  // Product tracking — theo dõi 1 SP qua thời gian
  @Get('product/:itemId/history')
  async getProductHistory(@Param('itemId') itemId: string)
  // → rank_history, price_history, sold_history, commission_history

  // Top products (cross-snapshot)
  @Get('top-products')
  async getTopProducts(@Query() query: { by?: 'appearances'|'streak'|'sold'|'revenue', limit?: number })

  // Top shops (cross-snapshot)
  @Get('top-shops')
  async getTopShops(@Query() query: { limit?: number })

  // New arrivals — SP mới xuất hiện trên leaderboard
  @Get('new-arrivals')
  async getNewArrivals(@Query() query: { hours?: number })

  // Dropping — SP biến mất khỏi leaderboard
  @Get('dropping')
  async getDroppingProducts(@Query() query: { hours?: number })

  // SQL-like query cho research (admin only)
  @Get('products')
  async queryProducts(@Query() query: {
    snapshotId?: string,
    shopId?: string,
    minPrice?: number, maxPrice?: number,
    minSold?: number,
    minCommission?: number,
    location?: string,
    isOfficial?: boolean,
    isFlashSale?: boolean,
    hasFreeShipping?: boolean,
    hasVideo?: boolean,
    sortBy?: string, sortOrder?: 'ASC'|'DESC',
    limit?: number, page?: number,
  })

  // Export CSV
  @Get('export/csv')
  async exportCsv(@Query() query: QueryLeaderboardDto)

  // Xóa snapshot (soft delete)
  @Delete(':id')
  async delete(@Param('id') id: string)
}
```

### Service Flow khi nhận data từ Extension

```typescript
async saveSnapshot(dto: SubmitLeaderboardDto, user: User) {
  // 1. Insert snapshot
  const snapshot = await this.snapshotRepo.save({
    leaderboardType: dto.leaderboardType,
    timeWindow: dto.timeWindow,
    channel: dto.channel,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName,
    totalOffers: dto.offers.length,
    rawResponse: dto.offers,  // Lưu raw để re-process
    source: 'chrome_extension_admin',
    submittedBy: user,
  });

  // 2. Insert từng product (bulk insert)
  const products = dto.offers.map((offer, index) => ({
    snapshotId: snapshot.id,
    itemId: offer.itemId,
    shopId: offer.shopId,
    rankPosition: index + 1,
    name: offer.name,
    brand: offer.brand,
    price: offer.price.current,
    priceOriginal: offer.price.original,
    discountPercent: offer.price.discount,
    soldPeriod: offer.sales.period,
    soldHistorical: offer.sales.historical,
    commissionSeller: offer.commission.seller,
    commissionSellerPct: parseCommission(offer.commission.seller),
    commissionDefault: offer.commission.default,
    commissionDefaultPct: parseCommission(offer.commission.default),
    // ... tất cả fields khác
    estRevenue: offer.price.current * offer.sales.period * parseCommission(offer.commission.seller) / 100,
    rawOffer: offer,  // Lưu raw
  }));
  await this.productRepo.save(products);

  // 3. Upsert shops
  for (const offer of dto.offers) {
    await this.shopRepo.upsert({
      shopId: offer.shopId,
      shopName: offer.shop.name,
      shopLocation: offer.shop.location,
      isOfficial: offer.shop.isOfficial,
      isVerified: offer.shop.isVerified,
      lastRating: offer.shop.rating,
      lastSeenAt: new Date(),
      // totalAppearances: increment
    }, ['shopId']);
  }

  // 4. Upsert product tracking
  for (const [index, offer] of dto.offers.entries()) {
    await this.trackingRepo.upsert({
      itemId: offer.itemId,
      shopId: offer.shopId,
      name: offer.name,
      currentPrice: offer.price.current,
      currentSoldPeriod: offer.sales.period,
      currentCommission: offer.commission.seller,
      lastSeenAt: new Date(),
      // Update lowest/highest price, best rank, histories
    }, ['itemId']);
    // Append to histories (JSONB array append)
  }

  // 5. Compute analytics
  const analytics = this.analyticsService.compute(dto.offers);
  await this.snapshotRepo.update(snapshot.id, { analytics });

  // 6. Update daily summary
  await this.analyticsService.updateDailySummary(snapshot, dto.offers, analytics);

  return { snapshotId: snapshot.id, totalProducts: dto.offers.length, analytics };
}
```

### Migration SQL — `database/migrations/069_create_shopee_leaderboard_tables.sql`

Chứa TẤT CẢ 5 bảng + indexes ở trên.

---

## Phần 3: Chrome Extension Admin — `chrome-extension-admin/`

### TẠO THƯ MỤC MỚI TÁCH BIỆT

```
chrome-extension-admin/
├── manifest.json
├── background.js
├── content.js
├── popup.html
├── popup.js
├── popup.css
├── panel.html
├── panel.js
├── panel.css
├── lib/
│   ├── shopee-api.js       # GraphQL queries + fetch
│   ├── parser.js            # Raw → ParsedOffer
│   └── analytics.js         # Client-side preview
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### manifest.json

```json
{
  "manifest_version": 3,
  "name": "VunVen Admin — Shopee Leaderboard",
  "description": "Crawl Shopee Affiliate Leaderboard (Admin only)",
  "version": "1.0.0",
  "permissions": ["storage", "alarms", "activeTab"],
  "host_permissions": [
    "https://affiliate.shopee.vn/*",
    "https://api.vunven.vn/*"
  ],
  "background": { "service_worker": "background.js" },
  "content_scripts": [{
    "matches": ["https://affiliate.shopee.vn/*"],
    "js": ["lib/shopee-api.js", "lib/parser.js", "content.js"],
    "css": ["panel.css"],
    "run_at": "document_idle"
  }],
  "action": {
    "default_popup": "popup.html",
    "default_icon": { "16": "icons/icon16.png", "48": "icons/icon48.png", "128": "icons/icon128.png" }
  }
}
```

### content.js — Chạy trên affiliate.shopee.vn

```
1. Inject floating button (góc phải dưới)
2. Click → toggle panel (inject panel.html vào page)
3. Panel UI:
   - Login: nhập JWT token hoặc email/password VunVen
   - Filters: type, time, channel, category dropdowns
   - "Crawl" button → fetch Shopee GQL same-origin
   - Auto-pagination: offset 0→20→40→60→80, delay 800ms
   - Progress bar + log
   - Preview table (compact)
   - "Gửi về VunVen" → chrome.runtime.sendMessage → background.js
   - Auto-crawl toggle (chrome.alarms, 30 phút)
   - Quick actions: "Crawl tất cả combo" (BestSelling 30d + Trending 7d + BestSelling Daily)
4. Handle chưa login affiliate.shopee.vn → hiện thông báo
```

### Shopee GQL (NGUYÊN VĂN — KHÔNG RÚT GỌN):

```graphql
query GetLeaderboardListQuery($categoryId: Long, $channel: LeaderboardChannel, $leaderboardType: LeaderboardType, $page: PaginationArgs, $price: FilterRange, $timeWindowFilter: LeaderboardTimeWindowFilter, $trace: String) {
  getLeaderboardList(categoryId: $categoryId, channel: $channel, leaderboardType: $leaderboardType, page: $page, price: $price, timeWindowFilter: $timeWindowFilter, trace: $trace) {
    offers {
      amsPeriodEndTime
      brandCommissionStatus
      defaultCommissionRate
      detail
      invitedCampaignOfferCard { campaignStatus commissionId freeSample higherCommission periodStartTime shopCommissionRate shopId uiType }
      isFreeSample
      isSellerInvited
      itemId
      longLink
      lowerSellerCommissionRateInfo { commissionId commissionVersion defaultCommissionRateDecreaseTo effectiveStartTime }
      maxCommissionRate
      offerCardType
      productLink
      ratingStar
      sellerCommissionId
      sellerCommissionProtectionInfo { commissionId commissionVersion defaultCommissionRate protectionEndTime }
      sellerCommissionRate
      sellerCommissionVersion
      shopId
      sold
      trace
    }
    page { hasMore limit offset totalCount }
    trace
  }
}
```

```graphql
query GetLeaderboardCategoryListQuery($lang: String) {
  getLeaderboardCategoryList(lang: $lang) { feCatId image l1BeCatId name }
}
```

### Enum Values (VERIFIED):

```
leaderboardType: LeaderboardBestSelling | LeaderboardTrending
timeWindowFilter: LeaderBoardTimeWindowDaily | LeaderBoardTimeWindow7Day | LeaderBoardTimeWindow30Day
channel: LeaderboardChannelAll | LeaderboardChannelLive | LeaderboardChannelVideo | LeaderboardChannelSocial
categoryId: string (l1BeCatId) — "100630", "100629"...
```

### Giá: nhân 100.000 — parse: `parseInt(value) / 100000`

### Pagination: offset += 20, max 100, delay 800ms, stop khi hasMore=false

### Endpoint URLs (fetch same-origin):
- `POST https://affiliate.shopee.vn/api/v3/gql/?q=getLeaderboardList`
- `POST https://affiliate.shopee.vn/api/v3/gql/?q=getLeaderboardCategoryList`

### parser.js — ParsedOffer format:

```javascript
{
  itemId, shopId, name, brand,
  shop: { name, rating, location, isOfficial, isVerified },
  price: { current, min, max, original, discount },
  sales: { period, historical, historicalText },
  commission: {
    seller, default, max,
    campaign: { rate, higher } | null,
    protected: { rate, until } | null,
    decreasing: { to, from } | null,
  },
  rating: { star, total, breakdown[], withImage, withText },
  inventory: { stock, variants: [{ name, options }] },
  features: { isFreeSample, isFlashSale, hasFreeShipping, hasVideo, hasCOD, voucher, bundleDeal, addOnDeal },
  meta: { image, liked, comments, createdAt, ageInDays, category },
  links: { product, affiliate },
}
```

### background.js

```
1. Nhận message: { action: 'submitLeaderboard', data }
2. Lấy JWT từ chrome.storage.local
3. POST https://api.vunven.vn/api/v1/shopee-leaderboard/submit
4. Trả kết quả về content.js

Login: POST https://api.vunven.vn/api/v1/auth/login → save token
Verify admin: GET https://api.vunven.vn/api/v1/users/me → check role

Auto-crawl: chrome.alarms.create('leaderboard-crawl', { periodInMinutes: 30 })
```

---

## Phần 4: Admin Panel — Dashboard

### Page: `admin-panel/src/app/shopee-leaderboard/page.tsx`

**Sections:**
1. **Filter bar:** type, time, channel, date range
2. **KPI cards** từ analytics
3. **Trend charts** (Recharts): giá TB, bán TB, HH TB theo ngày (từ daily_summary)
4. **Distribution charts:** HH, giá, giảm giá, khu vực
5. **Rankings:** top shops, top SP, top HH, top revenue
6. **Full data table:** sortable, filterable, searchable
7. **Product deep-dive:** click vào SP → xem lịch sử rank, giá, bán qua thời gian
8. **Snapshot history + Compare mode**
9. **New arrivals / Dropping products**
10. **Export CSV button**

---

## Quy tắc

1. `chrome-extension-admin/` TÁCH BIỆT — không chạm `chrome-extension/`
2. `shopee-leaderboard` module MỚI — không sửa `shopee` module
3. Convention NestJS: module → controller → service → entity → dto
4. Auth: `JwtAuthGuard` + `AdminGuard` mọi endpoint
5. Response: `{ success: boolean, data?: any, message?: string }`
6. Entity: `@Column({ name: 'snake_case' })`
7. Import vào `app.module.ts`
8. Migration trong `database/migrations/`
9. GQL query NGUYÊN VĂN — rút gọn → 400
10. `detail` là JSON object (không phải string)
11. Lưu `raw_offer` JSONB cho mỗi product — re-process sau
12. Lưu `raw_response` JSONB cho mỗi snapshot — backup toàn bộ
13. Fetch Shopee trong content.js (same-origin), gửi VunVen qua background.js (cross-origin)
14. Commission parse: "12,5%" → 12.5 (thay dấu phẩy thành chấm, bỏ %)
15. Price parse: `parseInt(shopeePrice) / 100000` = VNĐ
16. est_revenue = price × sold_period × commission_seller_pct / 100
17. Daily summary: upsert UNIQUE(date, type, timeWindow, channel, categoryId)
18. Product tracking: JSONB array append cho histories, không replace