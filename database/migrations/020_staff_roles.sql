-- Migration: Add staff roles
-- Date: 2026-02-04
-- Description: Add staff roles for CMS and Social management

-- Update role comment to include new roles
COMMENT ON COLUMN users.role IS 'User role: user, admin, super_admin, cms_staff, social_staff';

-- Create staff permissions table
CREATE TABLE IF NOT EXISTS staff_permissions (
    permission_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    module VARCHAR(50) NOT NULL,
    can_read BOOLEAN DEFAULT TRUE,
    can_create BOOLEAN DEFAULT FALSE,
    can_update BOOLEAN DEFAULT FALSE,
    can_delete BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, module)
);

-- Add comments
COMMENT ON TABLE staff_permissions IS 'Fine-grained permissions for staff members';
COMMENT ON COLUMN staff_permissions.module IS 'Module names: cms_posts, cms_careers, cms_contacts, cms_partnerships, cms_faqs, social_feed, chat_zones';

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_staff_permissions_user ON staff_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_permissions_module ON staff_permissions(module);

-- Default permissions for cms_staff role
-- (These will be assigned when user is promoted to cms_staff)
-- Modules: cms_posts, cms_careers, cms_contacts, cms_partnerships, cms_faqs

-- Default permissions for social_staff role
-- Modules: social_feed, chat_zones
