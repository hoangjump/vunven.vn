-- Migration: Share Deals System
-- Created: 2026-02-08
-- Description: Create tables for Share Deal feature with anti-cheating support
-- 
-- Share Deal Flow:
-- 1. User A creates share link → shorted URL with shareCode in subId3
-- 2. User B clicks link → tracked via url_click_logs
-- 3. User B buys → Shopee returns order with subId3
-- 4. System validates: item_id, shop_id, model_id match AND fraud check passes
-- 5. Sharer gets bonus (10% of buyer's cashback)

-- ============================================================
-- Table: share_deals
-- Stores share links created by users
-- ============================================================
CREATE TABLE share_deals (
    id SERIAL PRIMARY KEY,
    sharer_user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    share_code VARCHAR(20) UNIQUE NOT NULL,
    
    -- Link to URL shortener (reuse existing system)
    short_url_id INT REFERENCES shortened_urls(url_id) ON DELETE SET NULL,
    short_code VARCHAR(10),  -- Quick reference to shortened_urls.short_code
    
    -- Product info (for validation)
    original_url TEXT NOT NULL,
    platform VARCHAR(20) DEFAULT 'shopee',
    shop_id BIGINT,
    item_id BIGINT,
    model_id BIGINT,  -- Variant ID (optional)
    
    -- Sharer info at creation time (for fraud detection)
    sharer_ip VARCHAR(45),
    sharer_country VARCHAR(5),
    sharer_city VARCHAR(100),
    sharer_ua TEXT,
    
    -- Stats
    click_count INT DEFAULT 0,
    conversion_count INT DEFAULT 0,
    total_bonus_vnd DECIMAL(15,2) DEFAULT 0,
    total_bonus_xu INT DEFAULT 0,
    
    -- Status: active, expired, disabled
    status VARCHAR(20) DEFAULT 'active',
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- Table: share_deal_conversions
-- Records successful conversions (orders) from share links
-- ============================================================
CREATE TABLE share_deal_conversions (
    id SERIAL PRIMARY KEY,
    share_deal_id INT NOT NULL REFERENCES share_deals(id) ON DELETE CASCADE,
    
    -- Order info from Shopee API
    checkout_id VARCHAR(50),
    order_id VARCHAR(50),
    order_sn VARCHAR(50),
    order_platform VARCHAR(20) NOT NULL DEFAULT 'shopee',
    
    -- Item info (matched item from order)
    order_item_id BIGINT,
    order_shop_id BIGINT,
    order_model_id BIGINT,
    item_name VARCHAR(500),
    item_price DECIMAL(15,2),
    actual_amount DECIMAL(15,2),
    quantity INT DEFAULT 1,
    
    -- Commission from Shopee
    item_commission DECIMAL(15,2),  -- Commission từ item này
    
    -- Cashback & Bonus
    buyer_user_id INT REFERENCES users(user_id),  -- Nullable - buyer may not be our user
    buyer_cashback_vnd DECIMAL(15,2),  -- Cashback buyer nhận được
    sharer_bonus_vnd DECIMAL(15,2),    -- Bonus cho sharer (10% of buyer's cashback)
    sharer_bonus_xu INT,               -- Xu đã cộng cho sharer
    bonus_rate DECIMAL(5,2) DEFAULT 10.00,  -- % bonus rate
    
    -- Fraud check results
    fraud_score INT DEFAULT 0,
    fraud_flags TEXT[],  -- Array of flags: SAME_IP, SAME_UA, NEAR_LOCATION, etc.
    fraud_details JSONB,  -- Detailed fraud check info
    
    -- Click info (snapshot from url_click_logs)
    matched_click_id INT,  -- Reference to url_click_logs.log_id
    click_ip VARCHAR(45),
    click_country VARCHAR(5),
    click_city VARCHAR(100),
    click_ua TEXT,
    click_time TIMESTAMP,
    
    -- Status: pending, approved, rejected, flagged
    status VARCHAR(20) DEFAULT 'pending',
    status_reason TEXT,
    reviewed_by INT REFERENCES users(user_id),
    reviewed_at TIMESTAMP,
    
    -- Timestamps
    order_time TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Ensure one conversion per order per platform
    UNIQUE(order_id, order_platform, order_item_id)
);

-- ============================================================
-- Table: share_deal_leaderboard (Monthly rankings)
-- ============================================================
CREATE TABLE share_deal_leaderboard (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    period_month VARCHAR(7) NOT NULL,  -- Format: YYYY-MM
    
    -- Stats for the month
    total_shares INT DEFAULT 0,
    total_clicks INT DEFAULT 0,
    total_conversions INT DEFAULT 0,
    total_bonus_vnd DECIMAL(15,2) DEFAULT 0,
    total_bonus_xu INT DEFAULT 0,
    
    -- Ranking
    rank_position INT,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(user_id, period_month)
);

-- ============================================================
-- Indexes for performance
-- ============================================================

-- share_deals indexes
CREATE INDEX idx_share_deals_sharer ON share_deals(sharer_user_id);
CREATE INDEX idx_share_deals_code ON share_deals(share_code);
CREATE INDEX idx_share_deals_short_code ON share_deals(short_code);
CREATE INDEX idx_share_deals_status ON share_deals(status);
CREATE INDEX idx_share_deals_expires ON share_deals(expires_at);
CREATE INDEX idx_share_deals_item ON share_deals(item_id, shop_id);
CREATE INDEX idx_share_deals_created ON share_deals(created_at);

-- share_deal_conversions indexes
CREATE INDEX idx_conversions_share_deal ON share_deal_conversions(share_deal_id);
CREATE INDEX idx_conversions_status ON share_deal_conversions(status);
CREATE INDEX idx_conversions_order ON share_deal_conversions(order_id, order_platform);
CREATE INDEX idx_conversions_fraud ON share_deal_conversions(fraud_score);
CREATE INDEX idx_conversions_created ON share_deal_conversions(created_at);

-- leaderboard indexes
CREATE INDEX idx_leaderboard_period ON share_deal_leaderboard(period_month);
CREATE INDEX idx_leaderboard_rank ON share_deal_leaderboard(period_month, rank_position);

-- ============================================================
-- Triggers
-- ============================================================

-- Update share_deals stats when conversion is approved
CREATE OR REPLACE FUNCTION update_share_deal_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
        UPDATE share_deals 
        SET 
            conversion_count = conversion_count + 1,
            total_bonus_vnd = total_bonus_vnd + COALESCE(NEW.sharer_bonus_vnd, 0),
            total_bonus_xu = total_bonus_xu + COALESCE(NEW.sharer_bonus_xu, 0),
            updated_at = NOW()
        WHERE id = NEW.share_deal_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_share_deal_stats
AFTER INSERT OR UPDATE ON share_deal_conversions
FOR EACH ROW
EXECUTE FUNCTION update_share_deal_stats();

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_share_deals_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_share_deals_timestamp
BEFORE UPDATE ON share_deals
FOR EACH ROW
EXECUTE FUNCTION update_share_deals_timestamp();

CREATE TRIGGER trigger_conversions_timestamp
BEFORE UPDATE ON share_deal_conversions
FOR EACH ROW
EXECUTE FUNCTION update_share_deals_timestamp();

-- ============================================================
-- Add columns to existing tables
-- ============================================================

-- Add subId3 to shopee_orders for tracking share codes
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS sub_id3 VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_sub_id3 ON shopee_orders(sub_id3);
COMMENT ON COLUMN shopee_orders.sub_id3 IS 'Share code for Share Deal feature (from utm_content)';

-- Add CF geo columns to url_click_logs (if not exists)
ALTER TABLE url_click_logs ADD COLUMN IF NOT EXISTS latitude DECIMAL(10,7);
ALTER TABLE url_click_logs ADD COLUMN IF NOT EXISTS longitude DECIMAL(10,7);

-- ============================================================
-- Comments
-- ============================================================
COMMENT ON TABLE share_deals IS 'Share Deal links created by users for earning bonus';
COMMENT ON TABLE share_deal_conversions IS 'Successful conversions from share links with fraud check';
COMMENT ON TABLE share_deal_leaderboard IS 'Monthly leaderboard for share deal earnings';

COMMENT ON COLUMN share_deals.share_code IS 'Unique code for tracking (stored in Shopee subId3)';
COMMENT ON COLUMN share_deals.sharer_ip IS 'IP of sharer when creating link (from cf-connecting-ip)';
COMMENT ON COLUMN share_deal_conversions.fraud_score IS '0-100 score, >=70 auto-reject, 40-69 flag for review';
COMMENT ON COLUMN share_deal_conversions.fraud_flags IS 'Array of detected fraud signals';
