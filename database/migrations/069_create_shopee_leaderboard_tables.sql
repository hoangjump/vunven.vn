-- Shopee Affiliate Leaderboard — Research Database
-- 5 tables for market research: snapshots, products, shops, tracking, daily summary

-- 1. Snapshots — mỗi lần crawl
CREATE TABLE IF NOT EXISTS shopee_lb_snapshots (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  leaderboard_type VARCHAR(50) NOT NULL,
  time_window VARCHAR(50) NOT NULL,
  channel VARCHAR(50) NOT NULL DEFAULT 'All',
  category_id VARCHAR(20),
  category_name VARCHAR(100),
  total_offers INT NOT NULL,
  raw_response JSONB,
  analytics JSONB,
  source VARCHAR(50) DEFAULT 'chrome_extension_admin',
  submitted_by INT REFERENCES users(user_id),
  crawled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_snap_type ON shopee_lb_snapshots(leaderboard_type, time_window, crawled_at DESC);
CREATE INDEX idx_lb_snap_date ON shopee_lb_snapshots(crawled_at DESC);
CREATE INDEX idx_lb_snap_cat ON shopee_lb_snapshots(category_id, crawled_at DESC);

-- 2. Products — mỗi sản phẩm trong mỗi snapshot
CREATE TABLE IF NOT EXISTS shopee_lb_products (
  id BIGSERIAL PRIMARY KEY,
  snapshot_id UUID NOT NULL REFERENCES shopee_lb_snapshots(id) ON DELETE CASCADE,
  item_id VARCHAR(30) NOT NULL,
  shop_id VARCHAR(30) NOT NULL,
  rank_position INT NOT NULL,
  name TEXT NOT NULL,
  brand VARCHAR(200),
  category_id VARCHAR(20),
  image_url TEXT,
  product_link TEXT,
  affiliate_link TEXT,
  price BIGINT,
  price_min BIGINT,
  price_max BIGINT,
  price_original BIGINT,
  discount_percent INT DEFAULT 0,
  sold_period INT DEFAULT 0,
  sold_historical INT DEFAULT 0,
  sold_historical_text VARCHAR(20),
  commission_seller VARCHAR(20),
  commission_seller_pct DECIMAL(5,2),
  commission_default VARCHAR(20),
  commission_default_pct DECIMAL(5,2),
  commission_max VARCHAR(20),
  commission_campaign_rate VARCHAR(20),
  commission_campaign_higher BOOLEAN DEFAULT false,
  commission_protected BOOLEAN DEFAULT false,
  commission_protected_until BIGINT,
  commission_decreasing BOOLEAN DEFAULT false,
  commission_decreasing_to VARCHAR(20),
  rating_star DECIMAL(4,2),
  rating_total INT DEFAULT 0,
  rating_1star INT DEFAULT 0,
  rating_2star INT DEFAULT 0,
  rating_3star INT DEFAULT 0,
  rating_4star INT DEFAULT 0,
  rating_5star INT DEFAULT 0,
  rating_with_image INT DEFAULT 0,
  rating_with_text INT DEFAULT 0,
  stock INT DEFAULT 0,
  variant_count INT DEFAULT 0,
  shop_name VARCHAR(200),
  shop_rating DECIMAL(4,2),
  shop_location VARCHAR(100),
  shop_is_official BOOLEAN DEFAULT false,
  shop_is_verified BOOLEAN DEFAULT false,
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
  product_created_at BIGINT,
  product_age_days INT,
  liked_count INT DEFAULT 0,
  comment_count INT DEFAULT 0,
  est_revenue BIGINT DEFAULT 0,
  raw_offer JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_prod_snapshot ON shopee_lb_products(snapshot_id);
CREATE INDEX idx_lb_prod_item ON shopee_lb_products(item_id, created_at DESC);
CREATE INDEX idx_lb_prod_shop ON shopee_lb_products(shop_id, created_at DESC);
CREATE INDEX idx_lb_prod_rank ON shopee_lb_products(snapshot_id, rank_position);
CREATE INDEX idx_lb_prod_sold ON shopee_lb_products(sold_period DESC);
CREATE INDEX idx_lb_prod_commission ON shopee_lb_products(commission_seller_pct DESC);
CREATE INDEX idx_lb_prod_revenue ON shopee_lb_products(est_revenue DESC);
CREATE INDEX idx_lb_prod_category ON shopee_lb_products(category_id, created_at DESC);
CREATE INDEX idx_lb_prod_location ON shopee_lb_products(shop_location);
CREATE INDEX idx_lb_prod_date ON shopee_lb_products(created_at DESC);

-- 3. Shops — aggregated shop data
CREATE TABLE IF NOT EXISTS shopee_lb_shops (
  id SERIAL PRIMARY KEY,
  shop_id VARCHAR(30) NOT NULL UNIQUE,
  shop_name VARCHAR(200),
  shop_location VARCHAR(100),
  is_official BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  total_appearances INT DEFAULT 0,
  total_products_seen INT DEFAULT 0,
  avg_rating DECIMAL(4,2),
  last_rating DECIMAL(4,2),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_shop_appearances ON shopee_lb_shops(total_appearances DESC);
CREATE INDEX idx_lb_shop_location ON shopee_lb_shops(shop_location);

-- 4. Product tracking — theo dõi SP qua thời gian
CREATE TABLE IF NOT EXISTS shopee_lb_product_tracking (
  id SERIAL PRIMARY KEY,
  item_id VARCHAR(30) NOT NULL UNIQUE,
  shop_id VARCHAR(30) NOT NULL,
  name TEXT,
  brand VARCHAR(200),
  current_price BIGINT,
  lowest_price BIGINT,
  highest_price BIGINT,
  price_history JSONB DEFAULT '[]',
  current_sold_period INT DEFAULT 0,
  max_sold_period INT DEFAULT 0,
  sold_history JSONB DEFAULT '[]',
  current_commission VARCHAR(20),
  commission_history JSONB DEFAULT '[]',
  best_rank INT,
  rank_history JSONB DEFAULT '[]',
  total_appearances INT DEFAULT 0,
  appearances_best_selling INT DEFAULT 0,
  appearances_trending INT DEFAULT 0,
  streak_days INT DEFAULT 0,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lb_track_shop ON shopee_lb_product_tracking(shop_id);
CREATE INDEX idx_lb_track_appearances ON shopee_lb_product_tracking(total_appearances DESC);
CREATE INDEX idx_lb_track_streak ON shopee_lb_product_tracking(streak_days DESC);
CREATE INDEX idx_lb_track_last_seen ON shopee_lb_product_tracking(last_seen_at DESC);

-- 5. Daily summary — tổng hợp hàng ngày
CREATE TABLE IF NOT EXISTS shopee_lb_daily_summary (
  id SERIAL PRIMARY KEY,
  summary_date DATE NOT NULL,
  leaderboard_type VARCHAR(50) NOT NULL,
  time_window VARCHAR(50) NOT NULL,
  channel VARCHAR(50) DEFAULT 'All',
  category_id VARCHAR(20),
  total_products INT,
  total_sold BIGINT,
  avg_price BIGINT,
  median_price BIGINT,
  avg_rating DECIMAL(4,2),
  avg_commission_seller DECIMAL(5,2),
  avg_commission_default DECIMAL(5,2),
  avg_discount DECIMAL(5,2),
  official_shop_count INT DEFAULT 0,
  verified_shop_count INT DEFAULT 0,
  flash_sale_count INT DEFAULT 0,
  free_shipping_count INT DEFAULT 0,
  video_count INT DEFAULT 0,
  voucher_count INT DEFAULT 0,
  free_sample_count INT DEFAULT 0,
  top_item_id VARCHAR(30),
  top_item_name TEXT,
  top_item_sold INT,
  commission_distribution JSONB,
  price_distribution JSONB,
  location_distribution JSONB,
  discount_distribution JSONB,
  new_products_count INT DEFAULT 0,
  removed_products_count INT DEFAULT 0,
  snapshot_id UUID REFERENCES shopee_lb_snapshots(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(summary_date, leaderboard_type, time_window, channel, category_id)
);

CREATE INDEX idx_lb_daily_date ON shopee_lb_daily_summary(summary_date DESC);
CREATE INDEX idx_lb_daily_type ON shopee_lb_daily_summary(leaderboard_type, time_window, summary_date DESC);
