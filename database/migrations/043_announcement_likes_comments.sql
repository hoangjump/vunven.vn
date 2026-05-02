-- 043: Announcement likes and comments
-- Date: 2026-02-21

-- Likes table
CREATE TABLE IF NOT EXISTS announcement_likes (
    id SERIAL PRIMARY KEY,
    announcement_id INTEGER NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(announcement_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_announcement_likes_announcement ON announcement_likes(announcement_id);
CREATE INDEX IF NOT EXISTS idx_announcement_likes_user ON announcement_likes(user_id);

-- Comments table
CREATE TABLE IF NOT EXISTS announcement_comments (
    id SERIAL PRIMARY KEY,
    announcement_id INTEGER NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES announcement_comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcement_comments_announcement ON announcement_comments(announcement_id);
CREATE INDEX IF NOT EXISTS idx_announcement_comments_user ON announcement_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_announcement_comments_parent ON announcement_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_announcement_comments_created ON announcement_comments(created_at);

-- Add like_count and comment_count to announcements for quick access
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS like_count INTEGER DEFAULT 0;
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS comment_count INTEGER DEFAULT 0;
