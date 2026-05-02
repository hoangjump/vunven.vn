-- Migration: Messenger Link Tokens
-- Purpose: Store temporary tokens for Messenger account linking
-- Author: Vun Vén Team
-- Date: 2026-02-02

-- ============================================
-- Messenger Link Tokens Table
-- ============================================

CREATE TABLE IF NOT EXISTS messenger_link_tokens (
    id SERIAL PRIMARY KEY,
    psid VARCHAR(255) NOT NULL,                     -- Messenger Page-scoped User ID
    token VARCHAR(64) NOT NULL UNIQUE,              -- Secure random token
    is_used BOOLEAN DEFAULT FALSE,                  -- Chỉ dùng 1 lần
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL, -- Linked user (set after verification)
    expires_at TIMESTAMP NOT NULL,                  -- NOW() + 15 phút
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messenger_link_tokens_token ON messenger_link_tokens (token);
CREATE INDEX IF NOT EXISTS idx_messenger_link_tokens_psid ON messenger_link_tokens (psid);

-- ============================================
-- Comments
-- ============================================

COMMENT ON TABLE messenger_link_tokens IS 'Bảng lưu token liên kết tài khoản Messenger';
COMMENT ON COLUMN messenger_link_tokens.psid IS 'Messenger Page-scoped User ID';
COMMENT ON COLUMN messenger_link_tokens.token IS 'Token bảo mật để verify request';
COMMENT ON COLUMN messenger_link_tokens.is_used IS 'Đánh dấu token đã dùng (chỉ dùng 1 lần)';
COMMENT ON COLUMN messenger_link_tokens.user_id IS 'User ID sau khi liên kết thành công';
COMMENT ON COLUMN messenger_link_tokens.expires_at IS 'Thời điểm hết hạn (15 phút sau tạo)';
