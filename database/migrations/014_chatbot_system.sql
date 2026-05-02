-- Migration: Chatbot System (Facebook Messenger + Telegram)
-- Author: Vun Vén Team
-- Date: 2026-02-01

-- ============================================
-- 1. URL Shortener Tables
-- ============================================

-- Shortened URLs table
CREATE TABLE IF NOT EXISTS shortened_urls (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    short_code VARCHAR(10) NOT NULL UNIQUE,
    original_url TEXT NOT NULL,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shortened_urls_short_code ON shortened_urls (short_code);
CREATE INDEX IF NOT EXISTS idx_shortened_urls_user_id ON shortened_urls (user_id);

-- URL Click Logs table
CREATE TABLE IF NOT EXISTS url_click_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    url_id BIGINT NOT NULL REFERENCES shortened_urls(id) ON DELETE CASCADE,
    ip_address VARCHAR(45) NULL,
    referrer TEXT NULL,
    user_agent TEXT NULL,
    country_code CHAR(2) NULL,
    clicked_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_url_click_logs_url_id ON url_click_logs (url_id);
CREATE INDEX IF NOT EXISTS idx_url_click_logs_clicked_at ON url_click_logs (clicked_at);
CREATE INDEX IF NOT EXISTS idx_url_click_logs_url_id_clicked_at ON url_click_logs (url_id, clicked_at);

-- ============================================
-- 2. Facebook OAuth Table
-- ============================================

CREATE TABLE IF NOT EXISTS facebook_auth (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    facebook_id VARCHAR(255) NOT NULL UNIQUE,
    facebook_email VARCHAR(255),
    facebook_name VARCHAR(100),
    facebook_avatar_url TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_facebook_auth_user_id ON facebook_auth (user_id);
CREATE INDEX IF NOT EXISTS idx_facebook_auth_facebook_id ON facebook_auth (facebook_id);

-- ============================================
-- 3. Chatbot Sessions Table
-- ============================================

CREATE TABLE IF NOT EXISTS chatbot_sessions (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    platform VARCHAR(20) NOT NULL,                  -- 'messenger' | 'telegram'
    platform_user_id VARCHAR(255) NOT NULL,         -- Messenger PSID hoặc Telegram user_id
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE (platform, platform_user_id)
);

CREATE INDEX IF NOT EXISTS idx_chatbot_sessions_user_id ON chatbot_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_sessions_platform ON chatbot_sessions (platform);
CREATE INDEX IF NOT EXISTS idx_chatbot_sessions_platform_user_id ON chatbot_sessions (platform_user_id);

-- ============================================
-- 4. Telegram Link Codes Table
-- ============================================

CREATE TABLE IF NOT EXISTS telegram_link_codes (
    id SERIAL PRIMARY KEY,
    telegram_user_id VARCHAR(255) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,               -- Random code do server generate
    is_used BOOLEAN DEFAULT FALSE,                  -- Chỉ dùng 1 lần
    expires_at TIMESTAMP NOT NULL,                  -- NOW() + 15 phút
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_link_codes_code ON telegram_link_codes (code);
CREATE INDEX IF NOT EXISTS idx_telegram_link_codes_telegram_user_id ON telegram_link_codes (telegram_user_id);

-- ============================================
-- Comments
-- ============================================

COMMENT ON TABLE shortened_urls IS 'Bảng lưu trữ URL rút gọn';
COMMENT ON TABLE url_click_logs IS 'Bảng log click vào URL rút gọn';
COMMENT ON TABLE facebook_auth IS 'Bảng lưu thông tin đăng nhập Facebook của user';
COMMENT ON TABLE chatbot_sessions IS 'Bảng lưu phiên chatbot (Messenger/Telegram)';
COMMENT ON TABLE telegram_link_codes IS 'Bảng lưu mã liên kết Telegram tạm thời';
