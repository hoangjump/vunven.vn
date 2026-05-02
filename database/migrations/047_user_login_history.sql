-- =============================================
-- Migration 047: User Login History + Account Lockout
-- Tracks all login attempts for security & fraud detection
-- =============================================

CREATE TABLE user_login_history (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    device_type VARCHAR(20),
    browser VARCHAR(50),
    os VARCHAR(50),
    country VARCHAR(10),
    city VARCHAR(100),
    login_method VARCHAR(20) NOT NULL DEFAULT 'password',
    status VARCHAR(20) NOT NULL DEFAULT 'success',
    failure_reason VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for common queries
CREATE INDEX idx_login_history_user_id ON user_login_history(user_id, created_at DESC);
CREATE INDEX idx_login_history_email ON user_login_history(email, created_at DESC);
CREATE INDEX idx_login_history_ip ON user_login_history(ip_address, created_at DESC);
CREATE INDEX idx_login_history_status ON user_login_history(status, created_at DESC);

-- Cleanup: auto-delete records older than 90 days (run via cron)
-- DELETE FROM user_login_history WHERE created_at < NOW() - INTERVAL '90 days';

-- Add lockout columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_login_count INT DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP;

COMMENT ON TABLE user_login_history IS 'Tracks all login attempts for security auditing and fraud detection';
COMMENT ON COLUMN user_login_history.login_method IS 'password, google, facebook, api_token';
COMMENT ON COLUMN user_login_history.status IS 'success, failed, blocked, locked';
