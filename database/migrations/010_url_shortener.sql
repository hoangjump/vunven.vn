-- Migration: URL Shortener Tables
-- Created: 2026-02-01
-- Description: Create tables for URL shortening feature

-- Table: shortened_urls
-- Stores mapping between short_code and original_url
CREATE TABLE shortened_urls (
    url_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    short_code VARCHAR(10) UNIQUE NOT NULL,
    original_url TEXT NOT NULL,
    title VARCHAR(255),
    click_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Table: url_click_logs
-- Logs each click on shortened URLs for analytics
CREATE TABLE url_click_logs (
    log_id SERIAL PRIMARY KEY,
    url_id INT NOT NULL REFERENCES shortened_urls(url_id) ON DELETE CASCADE,
    ip_address VARCHAR(45),
    user_agent TEXT,
    referrer TEXT,
    country_code VARCHAR(5),
    city VARCHAR(100),
    device_type VARCHAR(20),
    browser VARCHAR(50),
    os VARCHAR(50),
    clicked_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_shortened_urls_user_id ON shortened_urls(user_id);
CREATE INDEX idx_shortened_urls_short_code ON shortened_urls(short_code);
CREATE INDEX idx_shortened_urls_created_at ON shortened_urls(created_at);
CREATE INDEX idx_url_click_logs_url_id ON url_click_logs(url_id);
CREATE INDEX idx_url_click_logs_clicked_at ON url_click_logs(clicked_at);

-- Function to update click_count automatically
CREATE OR REPLACE FUNCTION update_click_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE shortened_urls 
    SET click_count = click_count + 1, 
        updated_at = NOW()
    WHERE url_id = NEW.url_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to increment click_count on new click log
CREATE TRIGGER trigger_update_click_count
AFTER INSERT ON url_click_logs
FOR EACH ROW
EXECUTE FUNCTION update_click_count();

-- Comments
COMMENT ON TABLE shortened_urls IS 'Stores shortened URL mappings';
COMMENT ON TABLE url_click_logs IS 'Logs clicks on shortened URLs for analytics';
COMMENT ON COLUMN shortened_urls.short_code IS '7-character Base62 encoded unique identifier';
COMMENT ON COLUMN shortened_urls.click_count IS 'Total click count, auto-updated by trigger';
