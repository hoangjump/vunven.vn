-- =====================================================
-- MIGRATION: Coin System (Xu)
-- Description: Hệ thống Xu thay thế VND trực tiếp
-- Created: 2026-02-08
-- =====================================================

-- 1. Cấu hình tỷ giá Xu (Admin có thể chỉnh)
CREATE TABLE IF NOT EXISTS coin_config (
    id SERIAL PRIMARY KEY,
    
    -- Tỷ giá nhận Xu từ cashback (1 Xu = 10 VND)
    cashback_rate DECIMAL(10,4) NOT NULL DEFAULT 10.00,
    
    -- Tỷ giá rút Xu → Tiền (1 Xu = 10 VND)  
    withdraw_rate DECIMAL(10,4) NOT NULL DEFAULT 10.00,
    
    -- Tỷ giá đổi Xu → Voucher (1 Xu = 10 VND)
    voucher_rate DECIMAL(10,4) NOT NULL DEFAULT 10.00,
    
    -- Giới hạn rút
    min_withdraw_coins BIGINT NOT NULL DEFAULT 1000, -- 1000 Xu = 10k VND
    max_withdraw_coins BIGINT DEFAULT NULL, -- NULL = unlimited
    
    -- Tỷ lệ chia commission (%)
    platform_commission_percent INT NOT NULL DEFAULT 60,
    user_commission_percent INT NOT NULL DEFAULT 40,
    
    -- Referral bonus (Xu) - 1 Xu = 10 VND
    referral_bonus_coins BIGINT NOT NULL DEFAULT 5000, -- 50k VND
    referee_bonus_coins BIGINT NOT NULL DEFAULT 1000, -- 10k VND
    
    -- Trạng thái
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert default config
INSERT INTO coin_config (
    cashback_rate, withdraw_rate, voucher_rate,
    min_withdraw_coins, platform_commission_percent, user_commission_percent,
    referral_bonus_coins, referee_bonus_coins, is_active
) VALUES (
    10.00, 10.00, 10.00,
    1000, 60, 40,
    5000, 1000, TRUE
) ON CONFLICT DO NOTHING;

-- 2. Thêm cột coin_balance cho users
ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS coin_balance BIGINT DEFAULT 0;

-- 3. Bảng lịch sử giao dịch Xu
CREATE TABLE IF NOT EXISTS coin_transactions (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- Số Xu (+/-)
    amount BIGINT NOT NULL,
    
    -- Số dư sau giao dịch
    balance_after BIGINT NOT NULL,
    
    -- Loại giao dịch
    type VARCHAR(30) NOT NULL CHECK (type IN (
        'cashback',      -- Nhận từ mua sắm
        'withdraw',      -- Rút tiền
        'redeem',        -- Đổi voucher/quà
        'bonus',         -- Thưởng từ hệ thống
        'referral',      -- Thưởng giới thiệu
        'referee',       -- Thưởng được giới thiệu
        'adjustment',    -- Admin điều chỉnh
        'migration'      -- Chuyển từ balance cũ
    )),
    
    -- Tỷ giá áp dụng tại thời điểm giao dịch
    rate_applied DECIMAL(10,4),
    
    -- Giá trị VND tương đương
    vnd_equivalent DECIMAL(12,2),
    
    -- Reference ID (transaction_id, withdrawal_id, reward_id, etc)
    reference_type VARCHAR(50),
    reference_id VARCHAR(100),
    
    -- Mô tả
    description TEXT,
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW()
);

-- 4. Bảng Rewards (Voucher/Quà)
CREATE TABLE IF NOT EXISTS rewards (
    id SERIAL PRIMARY KEY,
    
    -- Thông tin cơ bản
    name VARCHAR(200) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    
    -- Loại reward
    type VARCHAR(30) NOT NULL CHECK (type IN (
        'voucher_shopee',    -- Voucher Shopee
        'voucher_lazada',    -- Voucher Lazada
        'voucher_tiki',      -- Voucher Tiki
        'voucher_grab',      -- Voucher Grab
        'phone_card',        -- Thẻ điện thoại
        'gift',              -- Quà vật lý
        'lucky_draw'         -- Vé quay may mắn
    )),
    
    -- Giá trị
    vnd_value DECIMAL(12,2) NOT NULL, -- Giá trị thực của voucher
    coin_cost BIGINT NOT NULL,        -- Số Xu cần để đổi
    
    -- Tồn kho
    stock INT DEFAULT -1, -- -1 = unlimited
    redeemed_count INT DEFAULT 0,
    
    -- Giới hạn
    limit_per_user INT DEFAULT NULL, -- NULL = unlimited
    
    -- Thời gian hiệu lực
    valid_from TIMESTAMP DEFAULT NOW(),
    valid_until TIMESTAMP DEFAULT NULL,
    
    -- Trạng thái
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE, -- Hiển thị nổi bật
    sort_order INT DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 5. Bảng lịch sử đổi quà
CREATE TABLE IF NOT EXISTS reward_redemptions (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    reward_id INT NOT NULL REFERENCES rewards(id) ON DELETE CASCADE,
    
    -- Chi tiết
    coin_spent BIGINT NOT NULL,
    vnd_value DECIMAL(12,2) NOT NULL,
    
    -- Trạng thái
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',      -- Đang xử lý
        'processing',   -- Đang gửi
        'delivered',    -- Đã giao
        'cancelled',    -- Đã hủy
        'expired'       -- Hết hạn
    )),
    
    -- Mã voucher (nếu có)
    voucher_code VARCHAR(100),
    voucher_expires_at TIMESTAMP,
    
    -- Ghi chú
    note TEXT,
    admin_note TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    delivered_at TIMESTAMP
);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_coin_transactions_user_id ON coin_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_coin_transactions_type ON coin_transactions(type);
CREATE INDEX IF NOT EXISTS idx_coin_transactions_created_at ON coin_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coin_transactions_reference ON coin_transactions(reference_type, reference_id);

CREATE INDEX IF NOT EXISTS idx_rewards_type ON rewards(type);
CREATE INDEX IF NOT EXISTS idx_rewards_active ON rewards(is_active, valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_rewards_featured ON rewards(is_featured, sort_order);

CREATE INDEX IF NOT EXISTS idx_reward_redemptions_user_id ON reward_redemptions(user_id);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_status ON reward_redemptions(status);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_created_at ON reward_redemptions(created_at DESC);

-- 7. Seed một số Rewards mẫu (1 Xu = 10 VND)
INSERT INTO rewards (name, description, image_url, type, vnd_value, coin_cost, is_active, is_featured, sort_order) VALUES
    ('Voucher Shopee 10K', 'Mã giảm giá 10.000đ cho đơn từ 0đ', 'https://cdn.vunven.vn/rewards/shopee-10k.png', 'voucher_shopee', 10000, 1000, TRUE, TRUE, 1),
    ('Voucher Shopee 20K', 'Mã giảm giá 20.000đ cho đơn từ 50K', 'https://cdn.vunven.vn/rewards/shopee-20k.png', 'voucher_shopee', 20000, 2000, TRUE, TRUE, 2),
    ('Voucher Shopee 50K', 'Mã giảm giá 50.000đ cho đơn từ 200K', 'https://cdn.vunven.vn/rewards/shopee-50k.png', 'voucher_shopee', 50000, 5000, TRUE, TRUE, 3),
    ('Thẻ điện thoại 10K', 'Nạp thẻ điện thoại 10.000đ', 'https://cdn.vunven.vn/rewards/phone-10k.png', 'phone_card', 10000, 1000, TRUE, FALSE, 10),
    ('Thẻ điện thoại 20K', 'Nạp thẻ điện thoại 20.000đ', 'https://cdn.vunven.vn/rewards/phone-20k.png', 'phone_card', 20000, 2000, TRUE, FALSE, 11),
    ('Thẻ điện thoại 50K', 'Nạp thẻ điện thoại 50.000đ', 'https://cdn.vunven.vn/rewards/phone-50k.png', 'phone_card', 50000, 5000, TRUE, FALSE, 12)
ON CONFLICT DO NOTHING;

-- 8. Function: Cộng/Trừ Xu cho user
CREATE OR REPLACE FUNCTION update_coin_balance(
    p_user_id INT,
    p_amount BIGINT,
    p_type VARCHAR(30),
    p_rate DECIMAL(10,4),
    p_vnd_equivalent DECIMAL(12,2),
    p_reference_type VARCHAR(50) DEFAULT NULL,
    p_reference_id VARCHAR(100) DEFAULT NULL,
    p_description TEXT DEFAULT NULL
) RETURNS TABLE(new_balance BIGINT, transaction_id INT) AS $$
DECLARE
    v_current_balance BIGINT;
    v_new_balance BIGINT;
    v_transaction_id INT;
BEGIN
    -- Lock user row
    SELECT coin_balance INTO v_current_balance 
    FROM users 
    WHERE user_id = p_user_id 
    FOR UPDATE;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found: %', p_user_id;
    END IF;
    
    -- Calculate new balance
    v_new_balance := v_current_balance + p_amount;
    
    -- Check if balance goes negative
    IF v_new_balance < 0 THEN
        RAISE EXCEPTION 'Insufficient coin balance. Current: %, Requested: %', v_current_balance, ABS(p_amount);
    END IF;
    
    -- Update user balance
    UPDATE users SET coin_balance = v_new_balance WHERE user_id = p_user_id;
    
    -- Insert transaction record
    INSERT INTO coin_transactions (
        user_id, amount, balance_after, type, rate_applied, 
        vnd_equivalent, reference_type, reference_id, description
    ) VALUES (
        p_user_id, p_amount, v_new_balance, p_type, p_rate,
        p_vnd_equivalent, p_reference_type, p_reference_id, p_description
    ) RETURNING id INTO v_transaction_id;
    
    RETURN QUERY SELECT v_new_balance, v_transaction_id;
END;
$$ LANGUAGE plpgsql;

-- 9. Function: Migrate balance cũ sang coin_balance (1 Xu = 10 VND)
CREATE OR REPLACE FUNCTION migrate_balance_to_coins(p_cashback_rate DECIMAL(10,4) DEFAULT 10.00)
RETURNS TABLE(user_id INT, old_balance DECIMAL, new_coins BIGINT) AS $$
BEGIN
    RETURN QUERY
    UPDATE users u
    SET coin_balance = FLOOR(balance / p_cashback_rate)
    WHERE balance > 0
    RETURNING u.user_id, u.balance, u.coin_balance;
END;
$$ LANGUAGE plpgsql;

-- Done!
SELECT 'Coin system migration completed!' AS status;
