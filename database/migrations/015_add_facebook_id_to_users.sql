-- Migration: Add facebook_id to users table
-- Unify OAuth providers (Google, Facebook) in users table

-- Add facebook_id column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS facebook_id VARCHAR(255) UNIQUE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_facebook_id ON users(facebook_id);

-- Comment
COMMENT ON COLUMN users.facebook_id IS 'Facebook OAuth user ID for login';

-- Note: facebook_auth table still exists for storing additional metadata
-- (avatar, name, email from Facebook profile)
