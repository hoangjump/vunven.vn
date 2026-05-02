-- Migration 048: User Sessions (active device management + session revocation)
-- CRITICAL #2: Track active sessions, enable remote logout

CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    jti VARCHAR(255) NOT NULL,
    device_type VARCHAR(50),
    browser VARCHAR(100),
    os VARCHAR(100),
    ip_address VARCHAR(45),
    login_method VARCHAR(20) DEFAULT 'password',
    last_active_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    revoked_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_jti ON user_sessions(jti);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON user_sessions(user_id, is_revoked) WHERE is_revoked = FALSE;

COMMENT ON TABLE user_sessions IS 'Active user sessions linked to refresh token JTIs';
COMMENT ON COLUMN user_sessions.jti IS 'Current refresh token JTI (updated on rotation)';
COMMENT ON COLUMN user_sessions.is_revoked IS 'Session manually revoked (remote logout)';
