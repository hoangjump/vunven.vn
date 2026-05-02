-- Migration: Add role column to users table
-- Date: 2026-01-28
-- Description: Add user role for admin access control

-- Add role column
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';

-- Update existing admin users (email contains 'admin')
UPDATE users 
SET role = 'admin' 
WHERE email LIKE '%admin%';

-- Ensure at least one admin exists (update first user as admin for testing)
UPDATE users 
SET role = 'admin' 
WHERE user_id = 1;

-- Add comment
COMMENT ON COLUMN users.role IS 'User role: user, admin, super_admin';

-- Add index for faster role-based queries
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
