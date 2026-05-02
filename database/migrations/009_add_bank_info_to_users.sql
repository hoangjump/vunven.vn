-- Migration: Add bank info columns to users table
-- Date: 2026-01-29

-- Add bank information columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100) NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(50) NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bank_account_name VARCHAR(100) NULL;

-- Add comment
COMMENT ON COLUMN users.bank_name IS 'Bank name for withdrawal';
COMMENT ON COLUMN users.bank_account_number IS 'Bank account number';
COMMENT ON COLUMN users.bank_account_name IS 'Bank account holder name';
