-- Migration 057: Referral Tiers (hệ thống cấp bậc giới thiệu)
-- Cho phép admin cấu hình commission rate theo số lượng referral

CREATE TABLE IF NOT EXISTS referral_tiers (
    id SERIAL PRIMARY KEY,

    -- Tier info
    name VARCHAR(100) NOT NULL,                    -- Tên tier (e.g. "Bronze", "Silver", "Gold")
    description TEXT,                              -- Mô tả quyền lợi

    -- Qualification
    min_referrals INTEGER NOT NULL DEFAULT 0,      -- Số referral tối thiểu để đạt tier
    min_total_earnings DECIMAL(12,2) DEFAULT 0,    -- Tổng thu nhập tối thiểu (VNĐ)

    -- Commission
    commission_rate DECIMAL(5,2) NOT NULL DEFAULT 5.00, -- % hoa hồng từ cashback người được giới thiệu
    bonus_xu INTEGER NOT NULL DEFAULT 0,           -- Xu thưởng khi đạt tier
    validity_days INTEGER NOT NULL DEFAULT 30,     -- Số ngày referral có hiệu lực

    -- Display
    icon VARCHAR(50),                              -- Emoji hoặc icon name
    color VARCHAR(20),                             -- Màu hiển thị (hex)
    sort_order INTEGER NOT NULL DEFAULT 0,         -- Thứ tự hiển thị (thấp → cao)

    -- Status
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Track user's current referral tier
CREATE TABLE IF NOT EXISTS user_referral_tiers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    tier_id INTEGER NOT NULL REFERENCES referral_tiers(id) ON DELETE CASCADE,

    -- Snapshot at time of tier assignment
    referral_count INTEGER NOT NULL DEFAULT 0,     -- Số referral khi đạt tier
    total_earnings DECIMAL(12,2) NOT NULL DEFAULT 0, -- Tổng thu nhập khi đạt tier

    achieved_at TIMESTAMP NOT NULL DEFAULT NOW(),  -- Thời điểm đạt tier
    expires_at TIMESTAMP,                          -- NULL = vĩnh viễn

    is_current BOOLEAN NOT NULL DEFAULT TRUE,      -- Tier hiện tại

    UNIQUE(user_id, tier_id)
);

-- Indexes
CREATE INDEX idx_referral_tiers_active ON referral_tiers(is_active, sort_order) WHERE is_active = TRUE;
CREATE INDEX idx_user_referral_tiers_user ON user_referral_tiers(user_id) WHERE is_current = TRUE;
CREATE INDEX idx_user_referral_tiers_tier ON user_referral_tiers(tier_id);

-- Seed default tiers
INSERT INTO referral_tiers (name, description, min_referrals, min_total_earnings, commission_rate, bonus_xu, validity_days, icon, color, sort_order)
VALUES
    ('Người mới', 'Bắt đầu giới thiệu bạn bè', 0, 0, 5.00, 0, 30, '🌱', '#9CA3AF', 0),
    ('Bronze', 'Giới thiệu từ 3 người', 3, 0, 7.00, 500, 60, '🥉', '#CD7F32', 1),
    ('Silver', 'Giới thiệu từ 10 người', 10, 50000, 10.00, 2000, 90, '🥈', '#C0C0C0', 2),
    ('Gold', 'Giới thiệu từ 25 người', 25, 200000, 12.00, 5000, 180, '🥇', '#FFD700', 3),
    ('Diamond', 'Giới thiệu từ 50 người', 50, 500000, 15.00, 10000, 365, '💎', '#B9F2FF', 4)
ON CONFLICT DO NOTHING;

-- Comments
COMMENT ON TABLE referral_tiers IS 'Cấp bậc giới thiệu — commission rate theo hiệu suất';
COMMENT ON TABLE user_referral_tiers IS 'Tier hiện tại của user trong hệ thống giới thiệu';
COMMENT ON COLUMN referral_tiers.commission_rate IS '% hoa hồng từ cashback người được giới thiệu';
COMMENT ON COLUMN referral_tiers.validity_days IS 'Số ngày referral earning có hiệu lực từ khi người mới đăng ký';
