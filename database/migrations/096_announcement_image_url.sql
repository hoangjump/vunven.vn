-- Add optional image URL for announcement hero/inline media.
ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);
