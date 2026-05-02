-- Migration: Add chat_id to telegram_link_codes
-- Purpose: Store Telegram chat_id to send success notification after linking
-- Author: Vun Vén Team
-- Date: 2026-02-01

-- Add chat_id column to telegram_link_codes
ALTER TABLE telegram_link_codes 
ADD COLUMN IF NOT EXISTS chat_id BIGINT;

COMMENT ON COLUMN telegram_link_codes.chat_id IS 'Telegram chat ID để gửi thông báo khi liên kết thành công';
