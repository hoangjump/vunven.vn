-- Migration: Events & Minigames System
-- events.vunven.vn - Hệ thống sự kiện + minigame

-- ═══════════════════════════════════════
-- 1. Bảng events (sự kiện)
-- ═══════════════════════════════════════
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    short_description VARCHAR(500),
    description TEXT,
    type VARCHAR(30) NOT NULL DEFAULT 'minigame',
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    banner_url VARCHAR(500),
    thumbnail_url VARCHAR(500),
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    total_budget_xu BIGINT DEFAULT 0,
    spent_xu BIGINT DEFAULT 0,
    max_plays_per_day INT DEFAULT 3,
    play_cost_xu BIGINT DEFAULT 0,
    min_rank VARCHAR(30),
    require_verified BOOLEAN DEFAULT FALSE,
    is_featured BOOLEAN DEFAULT FALSE,
    sort_order INT DEFAULT 0,
    config JSONB DEFAULT '{}',
    total_plays INT DEFAULT 0,
    total_participants INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_type ON events(type);
CREATE INDEX idx_events_slug ON events(slug);
CREATE INDEX idx_events_dates ON events(start_date, end_date);
CREATE INDEX idx_events_featured ON events(is_featured) WHERE is_featured = TRUE;

-- ═══════════════════════════════════════
-- 2. Bảng minigames (cấu hình game)
-- ═══════════════════════════════════════
CREATE TABLE IF NOT EXISTS minigames (
    id SERIAL PRIMARY KEY,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    game_type VARCHAR(30) NOT NULL,
    instructions TEXT,
    thumbnail_url VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    game_config JSONB DEFAULT '{}',
    prize_config JSONB DEFAULT '{}',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_minigames_event ON minigames(event_id);
CREATE INDEX idx_minigames_type ON minigames(game_type);

-- ═══════════════════════════════════════
-- 3. Bảng event_prizes (giải thưởng)
-- ═══════════════════════════════════════
CREATE TABLE IF NOT EXISTS event_prizes (
    id SERIAL PRIMARY KEY,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    label VARCHAR(200) NOT NULL,
    xu_amount BIGINT DEFAULT 0,
    probability DECIMAL(8,6) DEFAULT 0,
    max_wins INT DEFAULT 0,
    current_wins INT DEFAULT 0,
    image_url VARCHAR(500),
    color VARCHAR(7),
    type VARCHAR(30) DEFAULT 'xu',
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_event_prizes_event ON event_prizes(event_id);

-- ═══════════════════════════════════════
-- 4. Bảng game_plays (lịch sử chơi)
-- ═══════════════════════════════════════
CREATE TABLE IF NOT EXISTS game_plays (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    minigame_id INT NOT NULL REFERENCES minigames(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'started',
    xu_reward BIGINT DEFAULT 0,
    xu_cost BIGINT DEFAULT 0,
    prize_label VARCHAR(200),
    score INT DEFAULT 0,
    server_seed VARCHAR(64) NOT NULL,
    client_seed VARCHAR(64),
    result_data JSONB,
    ip_address VARCHAR(45),
    user_agent VARCHAR(500),
    play_duration_ms INT,
    coin_transaction_id INT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_game_plays_user ON game_plays(user_id);
CREATE INDEX idx_game_plays_event ON game_plays(event_id);
CREATE INDEX idx_game_plays_minigame ON game_plays(minigame_id);
CREATE INDEX idx_game_plays_created ON game_plays(created_at);
CREATE INDEX idx_game_plays_user_event_date ON game_plays(user_id, event_id, created_at);
CREATE INDEX idx_game_plays_leaderboard ON game_plays(xu_reward, user_id) WHERE status = 'completed';

-- ═══════════════════════════════════════
-- 5. Thêm event types vào coin_transactions
-- ═══════════════════════════════════════
-- CoinTransactionType đã hỗ trợ 'bonus', có thể dùng reference_type = 'event_reward' | 'event_play'
-- Không cần alter table, chỉ cần convention trong code.

COMMENT ON TABLE events IS 'Sự kiện trên nền tảng VunVen (events.vunven.vn)';
COMMENT ON TABLE minigames IS 'Cấu hình minigame cho từng sự kiện';
COMMENT ON TABLE event_prizes IS 'Giải thưởng sự kiện (vòng quay, cào thẻ, ...)';
COMMENT ON TABLE game_plays IS 'Lịch sử mỗi lượt chơi minigame (anti-cheat enabled)';
