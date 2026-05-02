-- Migration 091: White-label brand scoping for Vun Ven/Vun Ven shared core

ALTER TABLE order_claims
  ADD COLUMN IF NOT EXISTS brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  ADD COLUMN IF NOT EXISTS source_app VARCHAR(32) NOT NULL DEFAULT 'vunven';

ALTER TABLE coin_transactions
  ADD COLUMN IF NOT EXISTS brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  ADD COLUMN IF NOT EXISTS source_app VARCHAR(32) NOT NULL DEFAULT 'vunven';

ALTER TABLE withdrawal_requests
  ADD COLUMN IF NOT EXISTS brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  ADD COLUMN IF NOT EXISTS source_app VARCHAR(32) NOT NULL DEFAULT 'vunven';

ALTER TABLE user_notifications
  ADD COLUMN IF NOT EXISTS brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  ADD COLUMN IF NOT EXISTS source_app VARCHAR(32) NOT NULL DEFAULT 'vunven';

ALTER TABLE user_devices
  ADD COLUMN IF NOT EXISTS brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  ADD COLUMN IF NOT EXISTS source_app VARCHAR(32) NOT NULL DEFAULT 'vunven';

ALTER TABLE support_tickets
  ADD COLUMN IF NOT EXISTS brand VARCHAR(32) NOT NULL DEFAULT 'vunven',
  ADD COLUMN IF NOT EXISTS source_app VARCHAR(32) NOT NULL DEFAULT 'vunven';

CREATE INDEX IF NOT EXISTS idx_order_claims_brand_user ON order_claims(brand, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coin_transactions_brand_user ON coin_transactions(brand, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_brand_user ON withdrawal_requests(brand, user_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_notifications_brand_user ON user_notifications(brand, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_devices_brand_user ON user_devices(brand, user_id, last_active_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_brand_user ON support_tickets(brand, user_id, created_at DESC);

DROP INDEX IF EXISTS idx_order_claims_order_sn_platform;
CREATE UNIQUE INDEX IF NOT EXISTS idx_order_claims_order_sn_platform_brand
ON order_claims(order_sn, platform, brand);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_user_devices_user_device'
      AND conrelid = 'user_devices'::regclass
  ) THEN
    ALTER TABLE user_devices DROP CONSTRAINT uq_user_devices_user_device;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_user_devices_user_device_brand'
      AND conrelid = 'user_devices'::regclass
  ) THEN
    ALTER TABLE user_devices
      ADD CONSTRAINT uq_user_devices_user_device_brand UNIQUE (user_id, device_id, brand);
  END IF;
END $$;
