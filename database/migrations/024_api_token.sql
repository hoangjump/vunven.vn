-- Migration: Add API token for iPhone Shortcuts integration
-- User can use this token to create affiliate links via API

-- Add api_token column to users table
ALTER TABLE users
ADD COLUMN IF NOT EXISTS api_token VARCHAR(64) UNIQUE;

-- Add index for faster token lookup
CREATE INDEX IF NOT EXISTS idx_users_api_token ON users(api_token);

-- Comment for documentation
COMMENT ON COLUMN users.api_token IS 'Personal API token for iPhone Shortcuts integration';
