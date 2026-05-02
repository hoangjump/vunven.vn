-- Migration: Add token column to telegram_link_codes table
-- Purpose: Support web redirect login flow (similar to Messenger)
-- Date: 2024

-- Add token column for web redirect flow
ALTER TABLE telegram_link_codes 
ADD COLUMN IF NOT EXISTS token VARCHAR(64) NULL;

-- Create index on token for faster lookups
CREATE INDEX IF NOT EXISTS idx_telegram_link_codes_token ON telegram_link_codes(token);

-- Make code column nullable (since we can now use token instead)
ALTER TABLE telegram_link_codes 
ALTER COLUMN code DROP NOT NULL;

-- Add unique constraint on token (if not exists via index)
-- Note: This allows NULL values but enforces uniqueness for non-null values
ALTER TABLE telegram_link_codes
DROP CONSTRAINT IF EXISTS telegram_link_codes_token_unique;

ALTER TABLE telegram_link_codes
ADD CONSTRAINT telegram_link_codes_token_unique UNIQUE (token);
