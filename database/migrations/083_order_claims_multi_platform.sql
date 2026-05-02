-- 083: Order Claims multi-platform support (Shopee + Lazada + TikTok)
-- Adds platform column and renames shopee_data → platform_data

-- Add platform column
ALTER TABLE order_claims ADD COLUMN IF NOT EXISTS platform VARCHAR(20) DEFAULT 'shopee';

-- Rename shopee_data → platform_data
ALTER TABLE order_claims RENAME COLUMN shopee_data TO platform_data;

-- Index for platform filtering
CREATE INDEX IF NOT EXISTS idx_order_claims_platform ON order_claims(platform);

-- Update unique constraint: orderSn should be unique per platform (not globally)
-- Drop old unique constraint if exists, then add composite
DO $$
BEGIN
  -- Drop existing unique index on order_sn if exists
  IF EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'order_claims' AND indexname = 'idx_order_claims_order_sn'
  ) THEN
    DROP INDEX idx_order_claims_order_sn;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_order_claims_order_sn' AND conrelid = 'order_claims'::regclass
  ) THEN
    ALTER TABLE order_claims DROP CONSTRAINT uq_order_claims_order_sn;
  END IF;
END $$;

-- Composite unique: same orderSn can exist on different platforms
CREATE UNIQUE INDEX IF NOT EXISTS idx_order_claims_order_sn_platform
ON order_claims(order_sn, platform);
