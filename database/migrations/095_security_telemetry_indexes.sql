-- Indexes for real security telemetry queries and alert dedupe.
CREATE INDEX IF NOT EXISTS idx_security_events_type_created
  ON security_events (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_events_ip_created
  ON security_events (ip_address, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_events_user_created
  ON security_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_events_resolved_severity_created
  ON security_events (resolved, severity, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_alerts_resolved_severity_created
  ON security_alerts (is_resolved, severity, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_alerts_open_dedupe_key
  ON security_alerts ((metadata->>'dedupeKey'))
  WHERE is_resolved = false;

CREATE INDEX IF NOT EXISTS idx_user_login_history_email_status_created
  ON user_login_history (email, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_login_history_ip_status_created
  ON user_login_history (ip_address, status, created_at DESC);
