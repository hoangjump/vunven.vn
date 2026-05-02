-- Migration 035: Daily Check-in System
-- Nhiệm vụ hàng ngày: check-in nhận xu

-- Bảng lưu lịch sử check-in
CREATE TABLE IF NOT EXISTS daily_checkins (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id),
    checkin_date DATE NOT NULL,
    xu_earned INTEGER NOT NULL DEFAULT 10,
    streak_count INTEGER NOT NULL DEFAULT 1,
    bonus_xu INTEGER NOT NULL DEFAULT 0,       -- Xu bonus cho streak milestone
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(user_id, checkin_date)
);

-- Index cho query nhanh
CREATE INDEX IF NOT EXISTS idx_daily_checkins_user_id ON daily_checkins(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_checkins_date ON daily_checkins(checkin_date);
CREATE INDEX IF NOT EXISTS idx_daily_checkins_user_date ON daily_checkins(user_id, checkin_date DESC);

-- Config cho daily checkin (lưu trong platform_configs)
INSERT INTO platform_configs (config_key, config_value, description)
VALUES 
    ('daily_checkin_xu', '10', 'Số xu nhận được mỗi lần check-in'),
    ('daily_checkin_streak_bonus', '{"3": 5, "7": 15, "14": 30, "30": 100}', 'Bonus xu theo streak milestone (ngày: xu)')
ON CONFLICT (config_key) DO NOTHING;
