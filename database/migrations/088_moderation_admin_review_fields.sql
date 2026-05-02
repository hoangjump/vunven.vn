-- Admin moderation review metadata.

ALTER TABLE moderation_reports
  ADD COLUMN IF NOT EXISTS reviewed_by INT NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS admin_note TEXT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_moderation_reports_reviewed_by'
      AND table_name = 'moderation_reports'
  ) THEN
    ALTER TABLE moderation_reports
      ADD CONSTRAINT fk_moderation_reports_reviewed_by
      FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_moderation_reports_reviewed_by
  ON moderation_reports(reviewed_by);
