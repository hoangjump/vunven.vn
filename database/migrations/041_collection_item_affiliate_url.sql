-- Add affiliate_url and short_url to collection_items
-- So each item in a collection has its own tracked link with subId3=COL{id}
ALTER TABLE collection_items ADD COLUMN IF NOT EXISTS affiliate_url TEXT;
ALTER TABLE collection_items ADD COLUMN IF NOT EXISTS short_url VARCHAR(500);
