-- Migration: Add avatar column to users table
-- Date: 2026-02-05

-- Add avatar column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar VARCHAR(500);

-- Add comment
COMMENT ON COLUMN users.avatar IS 'URL of user avatar image from CDN';
