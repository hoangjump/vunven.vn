-- 077: Add is_pinned column to posts for social feed
ALTER TABLE posts ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE;

-- Index for pinned posts query
CREATE INDEX IF NOT EXISTS idx_posts_pinned ON posts (is_pinned) WHERE is_pinned = true;
