-- Daily checkin click tracking - verify via Shopee click report API
-- Lưu lịch sử tạo link và lịch sử xác nhận từ Shopee

CREATE TABLE IF NOT EXISTS daily_checkin_clicks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id),
    checkin_date DATE NOT NULL,
    
    -- Link generation info
    affiliate_link TEXT NOT NULL,
    sub_id1 VARCHAR(50) NOT NULL DEFAULT 'VunVen',
    sub_id2 VARCHAR(50),           -- user refcode
    sub_id3 VARCHAR(50) NOT NULL,  -- timestamp khi user bấm (epoch seconds)
    generated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Shopee verification
    status VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending | verified | failed | expired
    shopee_click_id VARCHAR(100),
    shopee_click_time INTEGER,      -- epoch seconds from Shopee
    shopee_click_region VARCHAR(50),
    shopee_sub_id VARCHAR(200),     -- full sub_id from Shopee response
    shopee_raw_response JSONB,      -- full API response for audit
    verified_at TIMESTAMP,
    verify_attempts INTEGER NOT NULL DEFAULT 0,
    last_verify_at TIMESTAMP,
    fail_reason VARCHAR(200),
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(user_id, checkin_date)
);

CREATE INDEX idx_checkin_clicks_user ON daily_checkin_clicks(user_id);
CREATE INDEX idx_checkin_clicks_date ON daily_checkin_clicks(checkin_date);
CREATE INDEX idx_checkin_clicks_status ON daily_checkin_clicks(status);
CREATE INDEX idx_checkin_clicks_subid3 ON daily_checkin_clicks(sub_id3);
