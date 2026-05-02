-- iOS App Store Review support:
-- - in-app account deletion request
-- - UGC report/block moderation primitives

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS account_status VARCHAR(32) NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS deletion_requested_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS scheduled_deletion_at TIMESTAMP NULL;

CREATE INDEX IF NOT EXISTS idx_users_account_status
  ON users(account_status);

CREATE TABLE IF NOT EXISTS moderation_reports (
  report_id SERIAL PRIMARY KEY,
  reporter_user_id INT NOT NULL,
  target_type VARCHAR(32) NOT NULL,
  target_id INT NOT NULL,
  reason VARCHAR(32) NOT NULL,
  note TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_moderation_reports_reporter
    FOREIGN KEY (reporter_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT chk_moderation_reports_target_type
    CHECK (target_type IN ('post', 'comment', 'chat_message')),
  CONSTRAINT chk_moderation_reports_reason
    CHECK (reason IN ('spam', 'abuse', 'adult', 'scam', 'other')),
  CONSTRAINT chk_moderation_reports_status
    CHECK (status IN ('pending', 'reviewed', 'dismissed', 'actioned'))
);

CREATE INDEX IF NOT EXISTS idx_moderation_reports_target
  ON moderation_reports(target_type, target_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_moderation_reports_reporter_target
  ON moderation_reports(reporter_user_id, target_type, target_id);

CREATE TABLE IF NOT EXISTS user_blocks (
  block_id SERIAL PRIMARY KEY,
  blocker_user_id INT NOT NULL,
  blocked_user_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_user_blocks_blocker
    FOREIGN KEY (blocker_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_user_blocks_blocked
    FOREIGN KEY (blocked_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT chk_user_blocks_not_self
    CHECK (blocker_user_id <> blocked_user_id),
  CONSTRAINT uq_user_blocks_blocker_blocked
    UNIQUE (blocker_user_id, blocked_user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker
  ON user_blocks(blocker_user_id);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked
  ON user_blocks(blocked_user_id);
