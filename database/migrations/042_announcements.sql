-- Admin Announcements system
CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    type VARCHAR(20) DEFAULT 'info', -- info, update, promo, warning, maintenance
    icon VARCHAR(10) DEFAULT '📢',
    is_pinned BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    author_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    published_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_announcements_active ON announcements(is_active, published_at DESC);
CREATE INDEX idx_announcements_pinned ON announcements(is_pinned, published_at DESC);
