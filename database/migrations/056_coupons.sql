-- Migration 056: Platform Coupons (mã giảm giá do admin quản lý)
-- Bảng coupons + coupon_claims (track user đã lưu/sử dụng)

-- 1. Coupons table (admin tạo & quản lý)
CREATE TABLE IF NOT EXISTS coupons (
    id SERIAL PRIMARY KEY,

    -- Coupon info
    code VARCHAR(50) NOT NULL UNIQUE,           -- Mã coupon (e.g. VUNVEN50K)
    title VARCHAR(200) NOT NULL,                -- Tiêu đề hiển thị
    description TEXT,                           -- Mô tả chi tiết
    image_url VARCHAR(500),                     -- Ảnh coupon

    -- Discount config
    discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage',
        -- percentage: giảm %, fixed: giảm cố định, free_shipping: miễn ship, cashback_boost: tăng hoàn tiền
    discount_value DECIMAL(12,2) NOT NULL DEFAULT 0,
        -- percentage: giá trị % (e.g. 10 = 10%), fixed: số tiền VNĐ (e.g. 50000)
    max_discount DECIMAL(12,2),                 -- Giới hạn giảm tối đa (cho percentage)
    min_spend DECIMAL(12,2) DEFAULT 0,          -- Đơn tối thiểu để áp dụng

    -- Scope
    merchant_id INTEGER REFERENCES merchants(merchant_id) ON DELETE SET NULL,  -- NULL = áp dụng tất cả
    category_id INTEGER REFERENCES categories(category_id) ON DELETE SET NULL, -- NULL = tất cả category
    platform VARCHAR(50),                       -- shopee, lazada, tiktok, all
    
    -- Limits
    total_quantity INTEGER,                     -- NULL = unlimited
    used_count INTEGER NOT NULL DEFAULT 0,      -- Số lần đã sử dụng
    per_user_limit INTEGER NOT NULL DEFAULT 1,  -- Số lần mỗi user được dùng

    -- Validity
    starts_at TIMESTAMP NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP,                       -- NULL = không hết hạn
    
    -- Display
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE, -- Hiển thị nổi bật
    is_public BOOLEAN NOT NULL DEFAULT TRUE,    -- FALSE = chỉ có code mới dùng được
    sort_order INTEGER NOT NULL DEFAULT 0,      -- Thứ tự hiển thị

    -- Metadata
    terms TEXT,                                 -- Điều kiện sử dụng
    created_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 2. Coupon Claims table (user lưu/sử dụng coupon)
CREATE TABLE IF NOT EXISTS coupon_claims (
    id SERIAL PRIMARY KEY,
    coupon_id INTEGER NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,

    -- Status
    status VARCHAR(20) NOT NULL DEFAULT 'saved',
        -- saved: đã lưu, used: đã sử dụng, expired: hết hạn
    
    -- Usage info
    used_at TIMESTAMP,
    order_id VARCHAR(100),                      -- Mã đơn hàng khi sử dụng
    discount_applied DECIMAL(12,2),             -- Số tiền đã giảm thực tế

    claimed_at TIMESTAMP NOT NULL DEFAULT NOW(),

    -- Each user can claim same coupon limited times
    UNIQUE(coupon_id, user_id, claimed_at)
);

-- Indexes for coupons
CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_active ON coupons(is_active, is_public) WHERE is_active = TRUE;
CREATE INDEX idx_coupons_featured ON coupons(is_featured, sort_order) WHERE is_featured = TRUE AND is_active = TRUE;
CREATE INDEX idx_coupons_merchant ON coupons(merchant_id) WHERE merchant_id IS NOT NULL;
CREATE INDEX idx_coupons_category ON coupons(category_id) WHERE category_id IS NOT NULL;
CREATE INDEX idx_coupons_expires ON coupons(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX idx_coupons_platform ON coupons(platform) WHERE platform IS NOT NULL;

-- Indexes for coupon_claims
CREATE INDEX idx_coupon_claims_user ON coupon_claims(user_id);
CREATE INDEX idx_coupon_claims_coupon ON coupon_claims(coupon_id);
CREATE INDEX idx_coupon_claims_status ON coupon_claims(user_id, status);
CREATE INDEX idx_coupon_claims_used ON coupon_claims(coupon_id, user_id) WHERE status = 'used';

-- Comments
COMMENT ON TABLE coupons IS 'Platform-managed coupons/vouchers (admin tạo)';
COMMENT ON TABLE coupon_claims IS 'User coupon claims — lưu/sử dụng coupon';
COMMENT ON COLUMN coupons.discount_type IS 'percentage | fixed | free_shipping | cashback_boost';
COMMENT ON COLUMN coupons.platform IS 'shopee | lazada | tiktok | all — sàn áp dụng';
COMMENT ON COLUMN coupon_claims.status IS 'saved | used | expired';
