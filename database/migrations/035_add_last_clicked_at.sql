-- Migration: Add last_clicked_at column to shortened_urls table
-- For tracking when a short URL was last accessed

ALTER TABLE shortened_urls 
ADD COLUMN IF NOT EXISTS last_clicked_at TIMESTAMP NULL;

-- Update existing records to set last_clicked_at from click logs
UPDATE shortened_urls su
SET last_clicked_at = (
  SELECT MAX(clicked_at) 
  FROM url_click_logs ucl 
  WHERE ucl.url_id = su.url_id
)
WHERE su.last_clicked_at IS NULL;

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_shortened_urls_last_clicked 
ON shortened_urls(last_clicked_at DESC NULLS LAST);

-- Add comment
COMMENT ON COLUMN shortened_urls.last_clicked_at IS 'Timestamp of the last click on this URL';
