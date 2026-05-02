-- Migration: Social Feed + Chat Zones
-- Author: Vun Vén Team
-- Date: 2026-02-01

-- ============================================
-- 1. Social Feed Tables
-- ============================================

-- Posts table
CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    content TEXT,
    image_url TEXT,
    video_url TEXT,
    post_type VARCHAR(20) NOT NULL,               -- 'text' | 'image' | 'video' | 'poll'
    is_published BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts (user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_is_published ON posts (is_published);

-- Polls table (1:1 với posts khi post_type = 'poll')
CREATE TABLE IF NOT EXISTS polls (
    id SERIAL PRIMARY KEY,
    post_id INT NOT NULL UNIQUE REFERENCES posts(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    expires_at TIMESTAMP,                         -- null = không hết hạn
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_polls_post_id ON polls (post_id);

-- Poll options table
CREATE TABLE IF NOT EXISTS poll_options (
    id SERIAL PRIMARY KEY,
    poll_id INT NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_text VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id ON poll_options (poll_id);

-- Poll votes table (1 user 1 vote per poll)
CREATE TABLE IF NOT EXISTS poll_votes (
    id SERIAL PRIMARY KEY,
    poll_id INT NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_id INT NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE (poll_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_poll_id ON poll_votes (poll_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_user_id ON poll_votes (user_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_option_id ON poll_votes (option_id);

-- Post likes table (1 user 1 like per post)
CREATE TABLE IF NOT EXISTS post_likes (
    id SERIAL PRIMARY KEY,
    post_id INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON post_likes (post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON post_likes (user_id);

-- Post comments table (support nested replies via parent_id)
CREATE TABLE IF NOT EXISTS post_comments (
    id SERIAL PRIMARY KEY,
    post_id INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    parent_id INT REFERENCES post_comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON post_comments (post_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_parent_id ON post_comments (parent_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_created_at ON post_comments (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_comments_user_id ON post_comments (user_id);

-- ============================================
-- 2. Chat Zones Tables
-- ============================================

-- Chat rooms table (fixed rooms, seeded)
CREATE TABLE IF NOT EXISTS chat_rooms (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    room_id INT NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_room_id_created_at ON chat_messages (room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages (user_id);

-- ============================================
-- 3. Seed Chat Rooms
-- ============================================

INSERT INTO chat_rooms (name, description, icon) VALUES
('Tập Sự Săn Sale', 'Nơi các tập sự chia sẻ deal hot và săn sale', '🔥'),
('Chéo Game', 'Nơi giao lưu, chơi game cùng nhau', '🎮'),
('Trò Chuyện Linh Tinh', 'Nói chuyện phiếm, tâm sự mọi thứ', '💭')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- Comments
-- ============================================

COMMENT ON TABLE posts IS 'Bảng lưu bài đăng từ employee/bot';
COMMENT ON TABLE polls IS 'Bảng lưu thông tin poll (liên kết 1:1 với posts)';
COMMENT ON TABLE poll_options IS 'Các option cho poll';
COMMENT ON TABLE poll_votes IS 'Vote của users cho poll';
COMMENT ON TABLE post_likes IS 'Like của users cho post';
COMMENT ON TABLE post_comments IS 'Comment của users cho post (support nested)';
COMMENT ON TABLE chat_rooms IS 'Các phòng chat cố định';
COMMENT ON TABLE chat_messages IS 'Tin nhắn trong các phòng chat';
