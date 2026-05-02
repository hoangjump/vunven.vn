-- Migration: Add google_id column to users table
-- Created: 2024-01-20
-- Purpose: Support Google OAuth authentication

-- Add google_id column
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) UNIQUE;

-- Create index for faster lookup
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);

-- Make password_hash nullable for Google-only accounts
ALTER TABLE users 
ALTER COLUMN password_hash DROP NOT NULL;

-- Comment
COMMENT ON COLUMN users.google_id IS 'Google OAuth user ID for social login';
