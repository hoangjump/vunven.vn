-- Migration 054: Support Tickets
-- User-facing support ticket system with replies and status tracking

-- Support tickets table
CREATE TABLE IF NOT EXISTS support_tickets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    ticket_number VARCHAR(20) NOT NULL UNIQUE,
    subject VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    priority VARCHAR(20) NOT NULL DEFAULT 'normal',
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    
    -- Optional reference to related entity
    related_type VARCHAR(50),          -- 'cashback', 'withdrawal', 'order_claim'
    related_id INTEGER,                -- ID of related entity
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    closed_at TIMESTAMP,
    assigned_to INTEGER REFERENCES users(user_id) ON DELETE SET NULL
);

-- Support ticket replies (messages in thread)
CREATE TABLE IF NOT EXISTS support_ticket_replies (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_staff BOOLEAN NOT NULL DEFAULT FALSE,
    is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON support_tickets(status);
CREATE INDEX idx_support_tickets_category ON support_tickets(category);
CREATE INDEX idx_support_tickets_assigned_to ON support_tickets(assigned_to);
CREATE INDEX idx_support_tickets_created_at ON support_tickets(created_at DESC);
CREATE INDEX idx_support_ticket_replies_ticket_id ON support_ticket_replies(ticket_id);

-- Comments
COMMENT ON TABLE support_tickets IS 'User support tickets with status tracking';
COMMENT ON COLUMN support_tickets.ticket_number IS 'Human-readable ticket ID (TV-XXXXXX)';
COMMENT ON COLUMN support_tickets.category IS 'general, cashback, withdrawal, account, technical, other';
COMMENT ON COLUMN support_tickets.priority IS 'low, normal, high, urgent';
COMMENT ON COLUMN support_tickets.status IS 'open, in_progress, waiting_user, resolved, closed';
COMMENT ON COLUMN support_tickets.related_type IS 'Optional link to cashback/withdrawal/order_claim';
COMMENT ON TABLE support_ticket_replies IS 'Messages in support ticket thread';
COMMENT ON COLUMN support_ticket_replies.is_staff IS 'True if reply is from staff/admin';
COMMENT ON COLUMN support_ticket_replies.is_internal_note IS 'True if only visible to staff';
