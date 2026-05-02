-- Telegram Ops Bot: staff links, drafts, media, and multi-image social posts

CREATE TABLE IF NOT EXISTS telegram_ops_staff_links (
  id SERIAL PRIMARY KEY,
  telegram_user_id VARCHAR(32) NOT NULL UNIQUE,
  telegram_username VARCHAR(120),
  staff_user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_admin_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  last_seen_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_ops_staff_links_staff_user
  ON telegram_ops_staff_links(staff_user_id);

CREATE TABLE IF NOT EXISTS telegram_ops_drafts (
  id SERIAL PRIMARY KEY,
  kind VARCHAR(30) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'composing',
  step VARCHAR(40),
  created_by_staff_user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  telegram_user_id VARCHAR(32) NOT NULL,
  telegram_chat_id VARCHAR(32) NOT NULL,
  telegram_message_id INTEGER,
  title VARCHAR(500),
  content TEXT,
  announcement_type VARCHAR(20),
  icon VARCHAR(10),
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  published_post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
  published_announcement_id INTEGER REFERENCES announcements(id) ON DELETE SET NULL,
  push_notification_id VARCHAR(80),
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_ops_drafts_user_status
  ON telegram_ops_drafts(telegram_user_id, status);
CREATE INDEX IF NOT EXISTS idx_telegram_ops_drafts_staff_created
  ON telegram_ops_drafts(created_by_staff_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS telegram_ops_draft_media (
  id SERIAL PRIMARY KEY,
  draft_id INTEGER NOT NULL REFERENCES telegram_ops_drafts(id) ON DELETE CASCADE,
  telegram_file_id VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  delete_url TEXT,
  provider VARCHAR(30) NOT NULL DEFAULT 'imgbb',
  sort_order INTEGER NOT NULL DEFAULT 0,
  mime_type VARCHAR(80),
  size INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telegram_ops_draft_media_draft_sort
  ON telegram_ops_draft_media(draft_id, sort_order);

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS source VARCHAR(50);

ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS source VARCHAR(50);

ALTER TABLE user_notifications
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS post_media (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL DEFAULT 'image',
  url TEXT NOT NULL,
  provider VARCHAR(30),
  sort_order INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_media_post_sort
  ON post_media(post_id, sort_order);
