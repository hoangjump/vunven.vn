-- Migration: Drop UNIQUE constraint on order_id in shopee_orders
-- Reason: Multiple items in same order share the same order_id
-- Each item is distinguished by order_sn + item_id + model_id
-- Date: 2026-02-15

-- Drop the unique constraint (may have been created in initial migration)
ALTER TABLE shopee_orders DROP CONSTRAINT IF EXISTS shopee_orders_order_id_key;

-- Keep the regular index for faster lookups
CREATE INDEX IF NOT EXISTS idx_shopee_orders_order_id ON shopee_orders(order_id);
