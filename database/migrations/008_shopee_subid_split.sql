-- Migration: Split subId into subId1 (platform) and subId2 (user refCode)
-- Purpose: Allow filtering orders by platform (admin) and user refCode (user)
-- 
-- subId1: Platform identifier (e.g., "VunVen") - Admin sees all orders with this
-- subId2: User ref code (e.g., "REF123") - User only sees their own orders
-- utmContent: Raw utm_content from Shopee API (format: "subId1----subId2")

-- Add new columns
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS sub_id1 VARCHAR(100);
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS sub_id2 VARCHAR(100);
ALTER TABLE shopee_orders ADD COLUMN IF NOT EXISTS utm_content VARCHAR(255);

-- Migrate existing data from sub_id to sub_id2 (user refCode was stored in sub_id)
UPDATE shopee_orders 
SET sub_id2 = sub_id 
WHERE sub_id IS NOT NULL AND sub_id2 IS NULL;

-- Set default platform name for existing orders
UPDATE shopee_orders 
SET sub_id1 = 'VunVen' 
WHERE sub_id1 IS NULL;

-- Create indexes for faster filtering
CREATE INDEX IF NOT EXISTS idx_shopee_orders_sub_id1 ON shopee_orders(sub_id1);
CREATE INDEX IF NOT EXISTS idx_shopee_orders_sub_id2 ON shopee_orders(sub_id2);

-- Drop old sub_id column (optional - uncomment if you want to remove it)
-- ALTER TABLE shopee_orders DROP COLUMN IF EXISTS sub_id;

-- Add comments for documentation
COMMENT ON COLUMN shopee_orders.sub_id1 IS 'Platform identifier (e.g., VunVen)';
COMMENT ON COLUMN shopee_orders.sub_id2 IS 'User ref code for tracking';
COMMENT ON COLUMN shopee_orders.utm_content IS 'Raw utm_content from Shopee API (subId1----subId2)';
