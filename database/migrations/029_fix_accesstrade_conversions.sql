-- Fix accesstrade_conversions: Add missing columns and rename mismatched ones
-- Entity has many columns that don't exist in DB yet

-- Rename mismatched columns
ALTER TABLE accesstrade_conversions RENAME COLUMN internal_status TO status;
ALTER TABLE accesstrade_conversions RENAME COLUMN transaction_time TO conversion_time;
ALTER TABLE accesstrade_conversions RENAME COLUMN approved_time TO approved_at;

-- Add missing columns from entity
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS click_time TIMESTAMP;
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP;
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS cashback_rate DECIMAL(5,2) DEFAULT 0;
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100);
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS campaign_name VARCHAR(255);
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS product_name VARCHAR(500);
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS product_category VARCHAR(100);
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS quantity INT DEFAULT 1;
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'VND';
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS cashback_transaction_id INT;
ALTER TABLE accesstrade_conversions ADD COLUMN IF NOT EXISTS is_processed BOOLEAN DEFAULT false;

-- Drop rejected_time (entity uses approved_at, no rejected column needed - status handles it)
-- Keep it for now since it has data potentially
