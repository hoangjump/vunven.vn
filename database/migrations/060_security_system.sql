-- =============================================
-- Migration 060: Security System
-- =============================================
-- MFA Settings, Security Events, IP Management,
-- Approval Workflows, Security Alerts
-- =============================================

-- =============================================
-- 1. MFA Settings Table
-- =============================================
CREATE TABLE user_mfa_settings (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    mfa_type VARCHAR(20) NOT NULL, -- 'totp', 'telegram'
    secret_key VARCHAR(255),
    backup_codes TEXT[],
    is_enabled BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_mfa_user ON user_mfa_settings(user_id);
CREATE INDEX idx_mfa_enabled ON user_mfa_settings(is_enabled);

-- =============================================
-- 2. Security Events Table
-- =============================================
CREATE TABLE security_events (
    id SERIAL PRIMARY KEY,
    event_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) DEFAULT 'medium', -- low, medium, high, critical
    user_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    details JSONB DEFAULT '{}',
    action_taken VARCHAR(100),
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP,
    resolved_by INT REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_security_events_user ON security_events(user_id, created_at DESC);
CREATE INDEX idx_security_events_type ON security_events(event_type, created_at DESC);
CREATE INDEX idx_security_events_ip ON security_events(ip_address, created_at DESC);
CREATE INDEX idx_security_events_severity ON security_events(severity, resolved, created_at DESC);

-- =============================================
-- 3. IP Whitelist Table
-- =============================================
CREATE TABLE ip_whitelist (
    id SERIAL PRIMARY KEY,
    ip_address VARCHAR(45) UNIQUE NOT NULL,
    cidr VARCHAR(45),
    description TEXT,
    created_by INT REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_ip_whitelist_active ON ip_whitelist(is_active);

-- =============================================
-- 4. IP Blacklist Table
-- =============================================
CREATE TABLE ip_blacklist (
    id SERIAL PRIMARY KEY,
    ip_address VARCHAR(45) UNIQUE NOT NULL,
    reason TEXT,
    threat_type VARCHAR(50),
    expires_at TIMESTAMP,
    created_by INT REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_ip_blacklist_active ON ip_blacklist(is_active);
CREATE INDEX idx_ip_blacklist_expires ON ip_blacklist(expires_at);

-- =============================================
-- 5. Approval Workflows Table (4-eye principle)
-- =============================================
CREATE TABLE approval_workflows (
    id SERIAL PRIMARY KEY,
    workflow_type VARCHAR(50) NOT NULL,
    target_id INT NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    requester_id INT NOT NULL REFERENCES users(user_id),
    approver_id INT REFERENCES users(user_id),
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected, cancelled
    request_data JSONB DEFAULT '{}',
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP,
    response_note TEXT
);

CREATE INDEX idx_approval_workflows_status ON approval_workflows(status, created_at DESC);
CREATE INDEX idx_approval_workflows_requester ON approval_workflows(requester_id, created_at DESC);
CREATE INDEX idx_approval_workflows_target ON approval_workflows(target_type, target_id);

-- =============================================
-- 6. Security Alerts Table
-- =============================================
CREATE TABLE security_alerts (
    id SERIAL PRIMARY KEY,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL, -- low, medium, high, critical
    title VARCHAR(255) NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT FALSE,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_by INT REFERENCES users(user_id),
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_security_alerts_unread ON security_alerts(is_read, created_at DESC);
CREATE INDEX idx_security_alerts_severity ON security_alerts(severity, is_resolved, created_at DESC);

-- =============================================
-- 7. Add account_status to users table
-- =============================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) DEFAULT 'active';
ALTER TABLE users ADD CONSTRAINT chk_account_status
    CHECK (account_status IN ('active', 'suspended', 'blocked', 'pending_verification'));

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP;

-- =============================================
-- 8. Function to check if IP is blocked
-- =============================================
CREATE OR REPLACE FUNCTION is_ip_blocked(p_ip_address VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
    v_is_blocked BOOLEAN := FALSE;
    v_expires_at TIMESTAMP;
BEGIN
    -- Check exact match
    SELECT is_active, expires_at INTO v_is_blocked, v_expires_at
    FROM ip_blacklist
    WHERE ip_address = p_ip_address
    LIMIT 1;

    -- If no exact match, check CIDR ranges
    IF NOT FOUND THEN
        SELECT is_active, expires_at INTO v_is_blocked, v_expires_at
        FROM ip_blacklist
        WHERE p_ip_address <<= cidr AND is_active = TRUE
          AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
        LIMIT 1;
    END IF;

    -- Check if block is expired
    IF v_is_blocked AND v_expires_at IS NOT NULL AND v_expires_at <= CURRENT_TIMESTAMP THEN
        RETURN FALSE;
    END IF;

    RETURN v_is_blocked;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 9. Function to check if IP is whitelisted
-- =============================================
CREATE OR REPLACE FUNCTION is_ip_whitelisted(p_ip_address VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
    v_is_whitelisted BOOLEAN := FALSE;
BEGIN
    -- Check exact match
    SELECT is_active INTO v_is_whitelisted
    FROM ip_whitelist
    WHERE ip_address = p_ip_address AND is_active = TRUE
    LIMIT 1;

    -- If no exact match, check CIDR ranges
    IF NOT FOUND THEN
        SELECT is_active INTO v_is_whitelisted
        FROM ip_whitelist
        WHERE p_ip_address <<= cidr AND is_active = TRUE
        LIMIT 1;
    END IF;

    RETURN v_is_whitelisted;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 10. Trigger to auto-create security alerts for critical events
-- =============================================
CREATE OR REPLACE FUNCTION create_security_alert()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create alerts for high or critical severity
    IF NEW.severity IN ('high', 'critical') AND (TG_OP = 'INSERT' OR NEW.severity != OLD.severity) THEN
        INSERT INTO security_alerts (
            alert_type,
            severity,
            title,
            description,
            metadata
        ) VALUES (
            NEW.event_type,
            NEW.severity,
            CASE NEW.severity
                WHEN 'high' THEN 'Security Alert: ' || NEW.event_type
                WHEN 'critical' THEN 'CRITICAL: ' || NEW.event_type
            END,
            COALESCE(NEW.details::text, '{}'),
            jsonb_build_object(
                'event_id', NEW.id,
                'ip_address', NEW.ip_address,
                'user_id', NEW.user_id
            )
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_security_alert
    AFTER INSERT OR UPDATE ON security_events
    FOR EACH ROW
    EXECUTE FUNCTION create_security_alert();

-- =============================================
-- 11. View for security dashboard metrics
-- =============================================
CREATE OR REPLACE VIEW v_security_metrics AS
SELECT
    (SELECT COUNT(*) FROM security_events WHERE created_at >= CURRENT_DATE) AS today_events,
    (SELECT COUNT(*) FROM security_events WHERE severity = 'critical' AND resolved = FALSE) AS active_critical,
    (SELECT COUNT(*) FROM ip_blacklist WHERE is_active = TRUE) AS blocked_ips,
    (SELECT COUNT(*) FROM ip_whitelist WHERE is_active = TRUE) AS whitelisted_ips,
    (SELECT COUNT(*) FROM approval_workflows WHERE status = 'pending') AS pending_approvals,
    (SELECT COUNT(*) FROM security_alerts WHERE is_read = FALSE) AS unread_alerts,
    (SELECT COUNT(*) FROM security_events WHERE event_type = 'admin_brute_force' AND created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours') AS brute_force_24h,
    (SELECT COUNT(*) FROM user_mfa_settings WHERE is_enabled = TRUE) AS mfa_enabled_users;

-- =============================================
-- 12. View for recent security activity
-- =============================================
CREATE OR REPLACE VIEW v_recent_security_activity AS
SELECT
    se.id,
    se.event_type,
    se.severity,
    se.ip_address,
    se.action_taken,
    se.created_at,
    u.email AS user_email,
    u.full_name AS user_name
FROM security_events se
LEFT JOIN users u ON se.user_id = u.user_id
ORDER BY se.created_at DESC
LIMIT 100;

-- =============================================
-- END OF MIGRATION
-- =============================================
