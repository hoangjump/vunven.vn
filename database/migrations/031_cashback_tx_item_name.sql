-- Migration: Add item_name to cashback_transactions
-- Purpose: Support multi-item orders from Shopee (each item = separate transaction)
-- Date: 2026-02-15

-- Add item_name column to show product name in user's transaction history
ALTER TABLE cashback_transactions 
ADD COLUMN IF NOT EXISTS item_name VARCHAR(500) NULL;

-- Add cashback_rate column to show cashback % per item
ALTER TABLE cashback_transactions 
ADD COLUMN IF NOT EXISTS cashback_rate DECIMAL(5,2) DEFAULT 0;

-- Comment
COMMENT ON COLUMN cashback_transactions.item_name IS 'Product name from Shopee order item';
COMMENT ON COLUMN cashback_transactions.cashback_rate IS 'Cashback rate percentage for this transaction';
