-- Migration 032: Order Claims (Nhập đơn hoàn tiền)
-- Users submit Shopee order IDs from Facebook group links → verify & cashback

CREATE TABLE IF NOT EXISTS order_claims (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id),
    order_sn VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
    order_amount DECIMAL(12,2) DEFAULT 0,
    cashback_amount DECIMAL(10,2) DEFAULT 0,
    xu_earned INT DEFAULT 0,
    source VARCHAR(50) DEFAULT 'facebook',           -- facebook | extension | other
    sub_id1 VARCHAR(100) DEFAULT 'VunVen',
    sub_id2 VARCHAR(100) DEFAULT 'FBGr',
    shopee_data JSONB DEFAULT NULL,                  -- raw Shopee order data when matched
    fail_reason VARCHAR(500) DEFAULT NULL,
    verified_at TIMESTAMP DEFAULT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(order_sn)                                 -- 1 đơn chỉ claim 1 lần
);

CREATE INDEX idx_order_claims_user ON order_claims(user_id);
CREATE INDEX idx_order_claims_status ON order_claims(status);
CREATE INDEX idx_order_claims_order_sn ON order_claims(order_sn);
