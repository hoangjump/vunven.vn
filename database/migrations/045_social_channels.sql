-- Social Channels (quản lý kênh thông tin hệ sinh thái)
CREATE TABLE IF NOT EXISTS social_channels (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    url VARCHAR(500) NOT NULL,
    platform VARCHAR(50) NOT NULL DEFAULT 'telegram',
    icon VARCHAR(50) DEFAULT '📢',
    members VARCHAR(50),
    badge VARCHAR(100),
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Seed data
INSERT INTO social_channels (name, description, url, platform, icon, members, badge, is_featured, sort_order) VALUES
('TiềnVề — Kênh thông báo', 'Nhận thông báo hoàn tiền, deal hot, mã giảm giá mỗi ngày', 'https://t.me/vunven_vn', 'telegram', '📢', '2K+', 'Chính thức', true, 1),
('TiềnVề — Nhóm cộng đồng', 'Thảo luận, chia sẻ deal, hỏi đáp về hoàn tiền', 'https://t.me/vunven_group', 'telegram', '👥', '1K+', 'Cộng đồng', false, 2),
('TiềnVề — Săn Deal', 'Tổng hợp deal giảm giá sốc từ Shopee, Lazada, TikTok Shop', 'https://t.me/vunven_deals', 'telegram', '🛒', '1.5K+', 'Deal hot', false, 3),
('TiềnVề — Nhóm Zalo', 'Nhóm Zalo chính thức để trao đổi, hỗ trợ nhanh', 'https://zalo.me/g/vunven', 'zalo', '💬', '500+', 'Zalo OA', true, 4),
('TiềnVề — Fanpage', 'Tin tức, review sản phẩm và chương trình khuyến mãi', 'https://www.facebook.com/vunven.vn', 'facebook', '❤️', NULL, 'Fanpage', true, 5),
('TiềnVề — Group Facebook', 'Cộng đồng chia sẻ kinh nghiệm mua sắm thông minh', 'https://www.facebook.com/groups/vunven.vn', 'facebook', '👥', '1K+', 'Group', false, 6),
('TiềnVề — Website', 'Trang chủ chính thức', 'https://vunven.vn', 'other', '🌐', NULL, 'Official', true, 7),
('Chrome Extension', 'Cài extension, tự động nhận hoàn tiền khi mua sắm', 'https://vunven.vn/extension', 'other', '⚡', NULL, 'Mới', false, 8);
