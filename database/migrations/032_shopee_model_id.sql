-- Migration: Add model_id to shopee_orders for multi-variant support
-- Purpose: Same item_id can appear multiple times in one order with different model_id (size/color)
-- Date: 2026-02-15

ALTER TABLE shopee_orders 
ADD COLUMN IF NOT EXISTS model_id VARCHAR(100) NULL;

COMMENT ON COLUMN shopee_orders.model_id IS 'Product model/variant ID from Shopee (different sizes/colors of same item)';
