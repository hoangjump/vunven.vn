-- Migration 044: Converter Bot — Add telegram_id to users
-- Allows linking Telegram accounts to system users for bot authentication

-- Add telegram_id column to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_id VARCHAR(50) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);
