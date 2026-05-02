-- 080: Add tags to posts for category filtering (HOT, Bách hoá, Điện tử, etc.)
ALTER TABLE posts ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]';

-- Index for tag filtering (GIN for JSONB array containment)
CREATE INDEX IF NOT EXISTS idx_posts_tags ON posts USING GIN (tags);
