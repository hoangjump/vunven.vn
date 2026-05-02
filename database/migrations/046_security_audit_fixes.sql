-- Migration 046: Security Audit Fixes
-- Date: 2025-01-XX
-- Description: H6 Admin Audit Trail + security hardening

-- ============================================
-- H6: Admin Audit Trail Table
-- ============================================
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id SERIAL PRIMARY KEY,
    admin_user_id INTEGER NOT NULL REFERENCES users(user_id),
    action VARCHAR(100) NOT NULL,            -- e.g. 'reset_password', 'adjust_balance', 'ban_user'
    target_type VARCHAR(50),                 -- e.g. 'user', 'withdrawal', 'transaction'
    target_id VARCHAR(100),                  -- ID of the affected resource
    details JSONB DEFAULT '{}',              -- Additional context (old/new values, reason)
    ip_address VARCHAR(45),                  -- Admin's IP address
    user_agent TEXT,                          -- Admin's User-Agent
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for querying by admin or target
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_user_id ON admin_audit_logs(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON admin_audit_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON admin_audit_logs(created_at);

-- ============================================
-- Security notes (no schema changes needed):
-- ============================================
-- C1: Race condition → Already uses FOR UPDATE in coins.repository.ts
-- C2/C3: JWT secret validation → Added to main.ts startup
-- C5: Media IDOR → Ownership check in media.service.ts
-- C6: check-email leak → Stripped from response DTO
-- C7: Facebook appsecret_proof → Added HMAC-SHA256
-- H1: Rate limiting → ThrottlerGuard applied globally
-- H2: Turnstile CAPTCHA → Made required in DTOs
-- H3: Logout → Invalidates refresh token
-- H4: Math.random → crypto.randomInt
-- H8: Max withdrawal amount check
-- H10: WebSocket CORS restricted
-- H14: Catbox file type validation
-- H16: API token query param removed
-- L2: Bcrypt rounds 10 → 12
-- L4: Admin password complexity
-- M1: Email removed from JWT payload
-- M4: SSL rejectUnauthorized configurable
-- M5: ParseIntPipe on userId params
-- M6: Admin balance adjustment bounded
-- M9: Bank fields removed from UpdateUserDto
-- M12: WebSocket message length validation
-- M14: URL validation on social feed posts
-- M16: WithdrawCoinsDto method @IsEnum
