-- Migration: Add coins_credited tracking to shopee_orders
-- Purpose: Track whether coins have been credited for completed orders

-- Add coins_credited column to shopee_orders
ALTER TABLE shopee_orders 
ADD COLUMN IF NOT EXISTS coins_credited BOOLEAN DEFAULT FALSE;

-- Add coins_credited_at column
ALTER TABLE shopee_orders 
ADD COLUMN IF NOT EXISTS coins_credited_at TIMESTAMP;

-- Add index for faster queries on uncredited completed orders
CREATE INDEX IF NOT EXISTS idx_shopee_orders_coins_credited 
ON shopee_orders (coins_credited) 
WHERE shopee_status = 'completed' AND coins_credited = FALSE;

-- Comment for documentation
COMMENT ON COLUMN shopee_orders.coins_credited IS 'Whether coins have been credited to user for this order';
COMMENT ON COLUMN shopee_orders.coins_credited_at IS 'Timestamp when coins were credited';
