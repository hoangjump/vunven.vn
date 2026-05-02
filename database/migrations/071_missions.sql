-- Missions: task-based rewards system
CREATE TABLE IF NOT EXISTS missions (
    mission_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    instructions TEXT, -- hướng dẫn chi tiết
    image_url TEXT, -- banner/thumbnail
    reward_xu INTEGER NOT NULL DEFAULT 0,
    reward_description VARCHAR(200), -- mô tả thưởng thêm (nếu có)
    max_per_user INTEGER DEFAULT 1, -- số lần mỗi user được làm (NULL = unlimited)
    max_total INTEGER DEFAULT NULL, -- tổng số lượt (NULL = unlimited)
    completed_count INTEGER NOT NULL DEFAULT 0,
    requires_proof BOOLEAN NOT NULL DEFAULT true, -- cần upload minh chứng
    proof_type VARCHAR(50) DEFAULT 'screenshot', -- screenshot | link | text
    category VARCHAR(50) DEFAULT 'social', -- social | shopping | referral | other
    priority INTEGER DEFAULT 0, -- sort order
    starts_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by INTEGER REFERENCES users(user_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mission_submissions (
    submission_id SERIAL PRIMARY KEY,
    mission_id INTEGER NOT NULL REFERENCES missions(mission_id),
    user_id INTEGER NOT NULL REFERENCES users(user_id),
    proof_image_url TEXT, -- ảnh minh chứng
    proof_link TEXT, -- link minh chứng (nếu cần)
    note TEXT, -- ghi chú của user
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | approved | rejected
    reward_xu INTEGER DEFAULT 0, -- xu thực nhận
    reviewed_by INTEGER REFERENCES users(user_id),
    reviewed_at TIMESTAMPTZ,
    reject_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_missions_active ON missions(is_active, starts_at, expires_at);
CREATE INDEX idx_mission_submissions_mission ON mission_submissions(mission_id);
CREATE INDEX idx_mission_submissions_user ON mission_submissions(user_id);
CREATE INDEX idx_mission_submissions_status ON mission_submissions(status);
