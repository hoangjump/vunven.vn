-- Allow multiple missions per day (6-8 times)
-- Drop UNIQUE(user_id, checkin_date) and add mission_number

-- Drop the old unique constraint
ALTER TABLE daily_checkin_clicks DROP CONSTRAINT IF EXISTS daily_checkin_clicks_user_id_checkin_date_key;

-- Add mission_number column
ALTER TABLE daily_checkin_clicks ADD COLUMN IF NOT EXISTS mission_number INTEGER NOT NULL DEFAULT 1;

-- New unique: 1 user + 1 date + 1 mission_number
ALTER TABLE daily_checkin_clicks ADD CONSTRAINT daily_checkin_clicks_user_date_mission_unique 
  UNIQUE(user_id, checkin_date, mission_number);

-- Index for counting missions per day
CREATE INDEX IF NOT EXISTS idx_checkin_clicks_user_date ON daily_checkin_clicks(user_id, checkin_date);
