-- =============================================
-- DATABASE: Cashback Platform
-- PostgreSQL Migration
-- =============================================

-- Bảng Danh mục
CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    icon_url VARCHAR(255),
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Người dùng
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    balance DECIMAL(10, 2) DEFAULT 0.00,
    is_verified BOOLEAN DEFAULT FALSE,
    referral_code VARCHAR(20) UNIQUE,
    referred_by INT REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Đối tác thương mại
CREATE TABLE merchants (
    merchant_id SERIAL PRIMARY KEY,
    merchant_name VARCHAR(200) NOT NULL,
    logo_url VARCHAR(255),
    description TEXT,
    website_url VARCHAR(255) NOT NULL,
    category_id INT REFERENCES categories(category_id),
    commission_rate DECIMAL(5, 2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    click_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Ưu đãi hoàn tiền
CREATE TABLE cashback_offers (
    offer_id SERIAL PRIMARY KEY,
    merchant_id INT NOT NULL REFERENCES merchants(merchant_id),
    offer_title VARCHAR(255) NOT NULL,
    cashback_rate DECIMAL(5, 2) NOT NULL,
    cashback_type VARCHAR(20) DEFAULT 'percentage' CHECK (cashback_type IN ('percentage', 'fixed')),
    max_cashback DECIMAL(10, 2),
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    terms_conditions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Tracking clicks
CREATE TABLE click_tracking (
    click_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id),
    offer_id INT NOT NULL REFERENCES cashback_offers(offer_id),
    tracking_token VARCHAR(100) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    is_converted BOOLEAN DEFAULT FALSE
);

-- Bảng Giao dịch hoàn tiền
CREATE TABLE cashback_transactions (
    transaction_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id),
    merchant_id INT NOT NULL REFERENCES merchants(merchant_id),
    click_id INT REFERENCES click_tracking(click_id),
    order_id VARCHAR(100) NOT NULL,
    order_amount DECIMAL(12, 2) NOT NULL,
    cashback_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'approved', 'rejected', 'paid')),
    purchase_date TIMESTAMP NOT NULL,
    confirmed_date TIMESTAMP,
    approved_date TIMESTAMP,
    rejected_date TIMESTAMP,
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Yêu cầu rút tiền
CREATE TABLE withdrawal_requests (
    withdrawal_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id),
    amount DECIMAL(10, 2) NOT NULL,
    method VARCHAR(50) NOT NULL CHECK (method IN ('bank_transfer', 'paypal', 'ewallet', 'voucher')),
    account_details JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP,
    completed_at TIMESTAMP,
    admin_note TEXT
);

-- Bảng Thông báo người dùng
CREATE TABLE user_notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(20) DEFAULT 'system' CHECK (type IN ('cashback', 'withdrawal', 'system', 'promotion')),
    is_read BOOLEAN DEFAULT FALSE,
    link_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Thu nhập từ giới thiệu
CREATE TABLE referral_earnings (
    referral_earning_id SERIAL PRIMARY KEY,
    referrer_id INT NOT NULL REFERENCES users(user_id),
    referred_user_id INT NOT NULL REFERENCES users(user_id),
    bonus_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP
);

-- Bảng Quản trị viên
CREATE TABLE admins (
    admin_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'support' CHECK (role IN ('super_admin', 'admin', 'support')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- =============================================
-- INDEXES
-- =============================================

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_referral_code ON users(referral_code);

CREATE INDEX idx_merchants_category ON merchants(category_id, is_active);
CREATE INDEX idx_merchants_name ON merchants(merchant_name);

CREATE INDEX idx_offers_active ON cashback_offers(is_active, start_date, end_date);
CREATE INDEX idx_offers_merchant ON cashback_offers(merchant_id);

CREATE INDEX idx_tracking_token ON click_tracking(tracking_token);
CREATE INDEX idx_tracking_user ON click_tracking(user_id, clicked_at);

CREATE INDEX idx_transactions_user_status ON cashback_transactions(user_id, status);
CREATE INDEX idx_transactions_merchant ON cashback_transactions(merchant_id, purchase_date);

CREATE INDEX idx_withdrawals_user_status ON withdrawal_requests(user_id, status);

CREATE INDEX idx_notifications_user_read ON user_notifications(user_id, is_read);

CREATE INDEX idx_referral_referrer ON referral_earnings(referrer_id);
CREATE INDEX idx_referral_referred ON referral_earnings(referred_user_id);
