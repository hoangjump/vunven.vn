-- Media table for storing uploaded files metadata
-- Supports Cloudflare R2 storage with multiple optimized variants

CREATE TABLE IF NOT EXISTS media (
    media_id SERIAL PRIMARY KEY,
    original_name VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL UNIQUE,
    mime_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'general',
    width INTEGER,
    height INTEGER,
    original_url VARCHAR(500) NOT NULL,
    variants JSONB,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    alt VARCHAR(255),
    caption VARCHAR(500),
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for fast queries
CREATE INDEX idx_media_file_name ON media(file_name);
CREATE INDEX idx_media_type ON media(type);
CREATE INDEX idx_media_user_id ON media(user_id);
CREATE INDEX idx_media_entity ON media(entity_type, entity_id);
CREATE INDEX idx_media_created_at ON media(created_at DESC);

-- Add avatar_url column to users table if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'avatar_url'
    ) THEN
        ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500);
    END IF;
END $$;

-- Add featured_image_id column to cms_posts table if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cms_posts' AND column_name = 'featured_image_id'
    ) THEN
        ALTER TABLE cms_posts ADD COLUMN featured_image_id INTEGER REFERENCES media(media_id) ON DELETE SET NULL;
    END IF;
END $$;

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_media_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_media_updated_at ON media;
CREATE TRIGGER trigger_media_updated_at
    BEFORE UPDATE ON media
    FOR EACH ROW
    EXECUTE FUNCTION update_media_updated_at();

-- Comment
COMMENT ON TABLE media IS 'Stores uploaded media files metadata with R2 CDN URLs and variants';
COMMENT ON COLUMN media.variants IS 'JSON object containing optimized variants: thumbnail, small, medium, large, webp, avif';
COMMENT ON COLUMN media.type IS 'Media type: avatar, blog, merchant, banner, general';
