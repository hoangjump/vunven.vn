-- 078: Add attachments (image URLs) to support tickets and replies
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]';
ALTER TABLE support_ticket_replies ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]';
