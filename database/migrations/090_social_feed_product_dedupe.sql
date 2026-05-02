-- 090: Store product classification keys for webhook social-feed dedupe.
ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS product_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS product_key VARCHAR(180) NULL;

CREATE INDEX IF NOT EXISTS idx_posts_product_key_created_at
  ON posts (product_key, created_at DESC)
  WHERE product_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_posts_webhook_recent_created_at
  ON posts (created_at DESC)
  WHERE source = 'webhook' AND is_published = true;
