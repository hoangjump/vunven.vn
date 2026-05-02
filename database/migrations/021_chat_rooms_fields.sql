-- Migration: Add fields to chat_rooms
-- Date: 2026-02-04
-- Description: Add slug, iconEmoji, sortOrder fields

ALTER TABLE chat_rooms
ADD COLUMN IF NOT EXISTS slug VARCHAR(100);

ALTER TABLE chat_rooms
ADD COLUMN IF NOT EXISTS icon_emoji VARCHAR(10) DEFAULT '💬';

ALTER TABLE chat_rooms
ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

-- Update slug from name
UPDATE chat_rooms 
SET slug = LOWER(REPLACE(name, ' ', '-'))
WHERE slug IS NULL;

-- Create index on slug
CREATE INDEX IF NOT EXISTS idx_chat_rooms_slug ON chat_rooms(slug);

-- Add comments
COMMENT ON COLUMN chat_rooms.slug IS 'URL-friendly identifier';
COMMENT ON COLUMN chat_rooms.icon_emoji IS 'Emoji icon for the room';
COMMENT ON COLUMN chat_rooms.sort_order IS 'Order for display';
