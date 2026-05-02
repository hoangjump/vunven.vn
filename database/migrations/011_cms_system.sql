-- =============================================
-- CMS System Database Schema
-- Quản lý nội dung động cho website
-- =============================================

-- 1. Categories table (danh mục cho CMS)
CREATE TABLE IF NOT EXISTS cms_categories (
    category_id SERIAL PRIMARY KEY,
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL CHECK (type IN ('blog', 'press', 'career', 'partnership', 'faq', 'guide')),
    icon VARCHAR(100),
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. CMS Posts table (bài viết chung)
CREATE TABLE IF NOT EXISTS cms_posts (
    post_id SERIAL PRIMARY KEY,
    category_id INT REFERENCES cms_categories(category_id) ON DELETE SET NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    excerpt TEXT,
    content TEXT,
    featured_image VARCHAR(500),
    type VARCHAR(50) NOT NULL CHECK (type IN ('blog', 'press', 'guide', 'faq')),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    author_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    view_count INT DEFAULT 0,
    is_featured BOOLEAN DEFAULT false,
    published_at TIMESTAMP,
    meta_title VARCHAR(255),
    meta_description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Career Positions table (vị trí tuyển dụng)
CREATE TABLE IF NOT EXISTS cms_careers (
    career_id SERIAL PRIMARY KEY,
    slug VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    location VARCHAR(255) DEFAULT 'TP. Hồ Chí Minh',
    employment_type VARCHAR(50) DEFAULT 'full-time' CHECK (employment_type IN ('full-time', 'part-time', 'contract', 'internship', 'remote')),
    experience_level VARCHAR(50) CHECK (experience_level IN ('fresher', 'junior', 'mid', 'senior', 'lead', 'manager')),
    salary_range VARCHAR(100),
    description TEXT,
    requirements TEXT,
    benefits TEXT,
    application_email VARCHAR(255) DEFAULT 'hr@vunven.vn',
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
    is_featured BOOLEAN DEFAULT false,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Partnership Applications table (đơn hợp tác)
CREATE TABLE IF NOT EXISTS cms_partnerships (
    partnership_id SERIAL PRIMARY KEY,
    company_name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    website VARCHAR(500),
    partnership_type VARCHAR(50) CHECK (partnership_type IN ('merchant', 'affiliate', 'advertiser', 'technology', 'other')),
    message TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'approved', 'rejected')),
    notes TEXT,
    reviewed_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Contact Messages table (tin nhắn liên hệ)
CREATE TABLE IF NOT EXISTS cms_contacts (
    contact_id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    subject VARCHAR(255),
    message TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('general', 'support', 'partnership', 'press', 'feedback', 'complaint')),
    status VARCHAR(20) DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'resolved', 'spam')),
    reply TEXT,
    replied_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    replied_at TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. FAQ Items table (câu hỏi thường gặp)
CREATE TABLE IF NOT EXISTS cms_faqs (
    faq_id SERIAL PRIMARY KEY,
    category_id INT REFERENCES cms_categories(category_id) ON DELETE SET NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INT DEFAULT 0,
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    view_count INT DEFAULT 0,
    helpful_count INT DEFAULT 0,
    not_helpful_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Site Settings table (cài đặt website)
CREATE TABLE IF NOT EXISTS cms_settings (
    setting_id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    type VARCHAR(20) DEFAULT 'text' CHECK (type IN ('text', 'number', 'boolean', 'json', 'html')),
    group_name VARCHAR(50) DEFAULT 'general',
    description VARCHAR(500),
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_cms_posts_type ON cms_posts(type);
CREATE INDEX IF NOT EXISTS idx_cms_posts_status ON cms_posts(status);
CREATE INDEX IF NOT EXISTS idx_cms_posts_slug ON cms_posts(slug);
CREATE INDEX IF NOT EXISTS idx_cms_posts_published ON cms_posts(published_at) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_cms_careers_status ON cms_careers(status);
CREATE INDEX IF NOT EXISTS idx_cms_contacts_status ON cms_contacts(status);
CREATE INDEX IF NOT EXISTS idx_cms_faqs_category ON cms_faqs(category_id);
CREATE INDEX IF NOT EXISTS idx_cms_categories_type ON cms_categories(type);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_cms_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ 
BEGIN
    -- Posts
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_cms_posts_updated') THEN
        CREATE TRIGGER trigger_cms_posts_updated
            BEFORE UPDATE ON cms_posts
            FOR EACH ROW EXECUTE FUNCTION update_cms_timestamp();
    END IF;
    
    -- Careers
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_cms_careers_updated') THEN
        CREATE TRIGGER trigger_cms_careers_updated
            BEFORE UPDATE ON cms_careers
            FOR EACH ROW EXECUTE FUNCTION update_cms_timestamp();
    END IF;
    
    -- Contacts
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_cms_contacts_updated') THEN
        CREATE TRIGGER trigger_cms_contacts_updated
            BEFORE UPDATE ON cms_contacts
            FOR EACH ROW EXECUTE FUNCTION update_cms_timestamp();
    END IF;
    
    -- FAQs
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_cms_faqs_updated') THEN
        CREATE TRIGGER trigger_cms_faqs_updated
            BEFORE UPDATE ON cms_faqs
            FOR EACH ROW EXECUTE FUNCTION update_cms_timestamp();
    END IF;
    
    -- Settings
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_cms_settings_updated') THEN
        CREATE TRIGGER trigger_cms_settings_updated
            BEFORE UPDATE ON cms_settings
            FOR EACH ROW EXECUTE FUNCTION update_cms_timestamp();
    END IF;
END $$;

-- =============================================
-- Seed Data
-- =============================================

-- Categories
INSERT INTO cms_categories (slug, name, description, type, icon, sort_order) VALUES
-- FAQ Categories
('don-hang-hoan-tien', 'Đơn hàng & Hoàn tiền', 'Câu hỏi về đơn hàng, trạng thái hoàn tiền', 'faq', 'shopping-cart', 1),
('thanh-toan-rut-tien', 'Thanh toán & Rút tiền', 'Hướng dẫn rút tiền, phương thức thanh toán', 'faq', 'credit-card', 2),
('tai-khoan', 'Tài khoản', 'Đăng ký, đăng nhập, bảo mật tài khoản', 'faq', 'user', 3),
('huong-dan-su-dung', 'Hướng dẫn sử dụng', 'Cách sử dụng các tính năng của VunVen', 'faq', 'book-open', 4),
-- Press Categories
('thong-cao', 'Thông cáo báo chí', 'Tin tức và thông cáo chính thức', 'press', 'newspaper', 1),
('tin-tuc', 'Tin tức', 'Tin tức về VunVen', 'press', 'rss', 2),
-- Career Departments
('engineering', 'Engineering', 'Đội ngũ kỹ thuật', 'career', 'code', 1),
('product', 'Product', 'Đội ngũ sản phẩm', 'career', 'box', 2),
('marketing', 'Marketing', 'Đội ngũ marketing', 'career', 'megaphone', 3),
('operations', 'Operations', 'Đội ngũ vận hành', 'career', 'settings', 4)
ON CONFLICT (slug) DO NOTHING;

-- FAQs
INSERT INTO cms_faqs (category_id, question, answer, sort_order, is_featured, is_active) VALUES
-- Đơn hàng & Hoàn tiền
((SELECT category_id FROM cms_categories WHERE slug = 'don-hang-hoan-tien'), 
'Hoàn tiền được ghi nhận sau bao lâu?', 
'Thông thường, hoàn tiền sẽ được ghi nhận trong vòng 24-48 giờ sau khi đơn hàng được xác nhận bởi đối tác (Shopee, Lazada...). Tuy nhiên, một số trường hợp có thể mất đến 7 ngày làm việc.', 
1, true, true),

((SELECT category_id FROM cms_categories WHERE slug = 'don-hang-hoan-tien'), 
'Tại sao đơn hàng của tôi không được ghi nhận?', 
'Có một số lý do khiến đơn hàng không được ghi nhận:
• Bạn đã sử dụng mã giảm giá không hợp lệ
• Trình duyệt chặn cookie tracking
• Đơn hàng bị hủy hoặc hoàn trả
• Không click qua link hoàn tiền của VunVen
Vui lòng liên hệ hỗ trợ nếu bạn cần kiểm tra đơn hàng cụ thể.', 
2, true, true),

((SELECT category_id FROM cms_categories WHERE slug = 'don-hang-hoan-tien'), 
'Mức hoàn tiền được tính như thế nào?', 
'Mức hoàn tiền được tính dựa trên phần trăm hoa hồng mà VunVen nhận được từ đối tác. Chúng tôi chia lại 60-90% hoa hồng này cho người dùng. Tỷ lệ cụ thể phụ thuộc vào từng đối tác và danh mục sản phẩm.', 
3, false, true),

-- Thanh toán & Rút tiền
((SELECT category_id FROM cms_categories WHERE slug = 'thanh-toan-rut-tien'), 
'Số dư tối thiểu để rút tiền là bao nhiêu?', 
'Số dư tối thiểu để rút tiền là 50.000đ. Bạn có thể đổi thưởng về tài khoản ngân hàng hoặc ví điện tử (Momo, ZaloPay).', 
1, true, true),

((SELECT category_id FROM cms_categories WHERE slug = 'thanh-toan-rut-tien'), 
'Rút tiền mất bao lâu?', 
'Yêu cầu rút tiền sẽ được xử lý trong vòng 1-3 ngày làm việc. Sau khi được duyệt, tiền sẽ được chuyển vào tài khoản của bạn trong vòng 24 giờ.', 
2, true, true),

((SELECT category_id FROM cms_categories WHERE slug = 'thanh-toan-rut-tien'), 
'Có mất phí rút tiền không?', 
'VunVen KHÔNG thu phí rút tiền. Tuy nhiên, một số ngân hàng có thể thu phí chuyển khoản tùy theo chính sách của họ.', 
3, false, true),

-- Tài khoản
((SELECT category_id FROM cms_categories WHERE slug = 'tai-khoan'), 
'Làm sao để đăng ký tài khoản?', 
'Bạn có thể đăng ký tài khoản VunVen bằng email hoặc đăng nhập nhanh qua Google. Quá trình đăng ký chỉ mất 30 giây và hoàn toàn miễn phí.', 
1, true, true),

((SELECT category_id FROM cms_categories WHERE slug = 'tai-khoan'), 
'Tôi quên mật khẩu, làm sao để lấy lại?', 
'Nhấn vào "Quên mật khẩu" tại trang đăng nhập, nhập email đã đăng ký. Chúng tôi sẽ gửi link đặt lại mật khẩu vào email của bạn.', 
2, false, true),

-- Hướng dẫn sử dụng
((SELECT category_id FROM cms_categories WHERE slug = 'huong-dan-su-dung'), 
'Cách sử dụng VunVen để nhận hoàn tiền?', 
'Rất đơn giản:
1. Copy link sản phẩm từ Shopee, Lazada, Tiki...
2. Dán vào ô "Lấy hoàn tiền" trên VunVen
3. Click "Lấy hoàn tiền" để tạo link
4. Mua sắm qua link đó và nhận hoàn tiền!', 
1, true, true),

((SELECT category_id FROM cms_categories WHERE slug = 'huong-dan-su-dung'), 
'VunVen hỗ trợ những sàn thương mại điện tử nào?', 
'Hiện tại VunVen hỗ trợ:
• Shopee (hoàn tiền đến 6%)
• Lazada (hoàn tiền đến 5%)
• Tiki (hoàn tiền đến 4%)
• Sendo (hoàn tiền đến 5%)
Chúng tôi đang liên tục mở rộng thêm các đối tác mới.', 
2, true, true)
ON CONFLICT DO NOTHING;

-- Press Releases / Thông cáo báo chí
INSERT INTO cms_posts (category_id, slug, title, excerpt, content, type, status, is_featured, published_at) VALUES
((SELECT category_id FROM cms_categories WHERE slug = 'thong-cao'),
'vunven-dat-moc-100000-nguoi-dung',
'VunVen đạt mốc 100.000 người dùng sau 6 tháng ra mắt',
'Nền tảng hoàn tiền VunVen ghi nhận mức tăng trưởng ấn tượng với 100.000 người dùng đăng ký...',
'<h2>Cột mốc quan trọng</h2>
<p>Sau 6 tháng chính thức ra mắt, VunVen tự hào thông báo đã đạt được cột mốc 100.000 người dùng đăng ký. Đây là minh chứng cho sự tin tưởng của người tiêu dùng Việt Nam đối với dịch vụ hoàn tiền của chúng tôi.</p>

<h2>Những con số ấn tượng</h2>
<ul>
<li>100.000+ người dùng đăng ký</li>
<li>500.000+ đơn hàng được tracking</li>
<li>10 tỷ VNĐ+ đã hoàn tiền cho người dùng</li>
<li>4.8/5 đánh giá trung bình từ người dùng</li>
</ul>

<h2>Cam kết của VunVen</h2>
<p>Chúng tôi cam kết tiếp tục cải thiện dịch vụ, mở rộng đối tác và mang đến trải nghiệm mua sắm tiết kiệm tốt nhất cho người dùng Việt Nam.</p>',
'press', 'published', true, '2026-01-15 09:00:00'),

((SELECT category_id FROM cms_categories WHERE slug = 'thong-cao'),
'vunven-hop-tac-shopee-affiliate',
'VunVen hợp tác chiến lược với Shopee Affiliate',
'VunVen chính thức trở thành đối tác của chương trình Shopee Affiliate, mang đến cashback cao nhất...',
'<h2>Hợp tác chiến lược</h2>
<p>VunVen vui mừng thông báo đã chính thức trở thành đối tác chiến lược của chương trình Shopee Affiliate tại Việt Nam.</p>

<h2>Lợi ích cho người dùng</h2>
<p>Với sự hợp tác này, người dùng VunVen sẽ được hưởng:</p>
<ul>
<li>Hoàn tiền lên đến 6% cho mọi đơn hàng Shopee</li>
<li>Ưu đãi độc quyền trong các chiến dịch lớn (11.11, 12.12...)</li>
<li>Ghi nhận đơn hàng nhanh chóng và chính xác</li>
</ul>',
'press', 'published', false, '2025-12-01 10:00:00'),

((SELECT category_id FROM cms_categories WHERE slug = 'tin-tuc'),
'ra-mat-tinh-nang-rut-gon-link',
'Ra mắt tính năng rút gọn link thông minh',
'VunVen giới thiệu tính năng rút gọn link mới, giúp chia sẻ link hoàn tiền dễ dàng hơn...',
'<h2>Tính năng mới</h2>
<p>Chúng tôi vừa ra mắt tính năng rút gọn link thông minh, cho phép người dùng tạo link ngắn gọn để chia sẻ với bạn bè và người thân.</p>

<h2>Cách sử dụng</h2>
<ol>
<li>Tạo link hoàn tiền như bình thường</li>
<li>Link sẽ tự động được rút gọn</li>
<li>Chia sẻ link ngắn gọn với mọi người</li>
</ol>',
'press', 'published', false, '2026-02-01 08:00:00')
ON CONFLICT (slug) DO NOTHING;

-- Careers
INSERT INTO cms_careers (slug, title, department, location, employment_type, experience_level, salary_range, description, requirements, benefits, status, is_featured) VALUES
('senior-backend-developer',
'Senior Backend Developer',
'Engineering',
'TP. Hồ Chí Minh / Remote',
'full-time',
'senior',
'25-40 triệu VNĐ',
'<p>Chúng tôi đang tìm kiếm Senior Backend Developer để phát triển và mở rộng hệ thống backend của VunVen.</p>
<h3>Mô tả công việc</h3>
<ul>
<li>Thiết kế và phát triển các API và microservices</li>
<li>Tối ưu hiệu suất và khả năng mở rộng của hệ thống</li>
<li>Code review và mentor các thành viên trong team</li>
<li>Làm việc với Product team để định hình roadmap kỹ thuật</li>
</ul>',
'<ul>
<li>5+ năm kinh nghiệm với Node.js/NestJS hoặc tương đương</li>
<li>Thành thạo TypeScript, PostgreSQL, Redis</li>
<li>Kinh nghiệm với Docker, CI/CD</li>
<li>Hiểu biết về system design và architecture patterns</li>
<li>Khả năng giao tiếp tốt bằng tiếng Anh</li>
</ul>',
'<ul>
<li>Lương cạnh tranh + thưởng performance</li>
<li>Bảo hiểm sức khỏe cho bạn và gia đình</li>
<li>Macbook Pro + màn hình 27"</li>
<li>Flexible working hours</li>
<li>Du lịch team building hàng năm</li>
</ul>',
'published', true),

('frontend-developer',
'Frontend Developer (React/Next.js)',
'Engineering',
'TP. Hồ Chí Minh',
'full-time',
'mid',
'18-28 triệu VNĐ',
'<p>Gia nhập team Frontend để xây dựng giao diện người dùng đẹp mắt và performant.</p>
<h3>Mô tả công việc</h3>
<ul>
<li>Phát triển UI/UX với React và Next.js</li>
<li>Implement responsive design với TailwindCSS</li>
<li>Tối ưu Web Vitals và SEO</li>
<li>Làm việc chặt chẽ với Design team</li>
</ul>',
'<ul>
<li>3+ năm kinh nghiệm với React</li>
<li>Kinh nghiệm với Next.js, TypeScript</li>
<li>Thành thạo TailwindCSS hoặc CSS-in-JS</li>
<li>Hiểu biết về Web Performance optimization</li>
</ul>',
'<ul>
<li>Lương cạnh tranh + review 6 tháng/lần</li>
<li>Bảo hiểm sức khỏe</li>
<li>Đồ ăn và thức uống miễn phí</li>
<li>Budget học tập hàng năm</li>
</ul>',
'published', false),

('marketing-intern',
'Marketing Intern',
'Marketing',
'TP. Hồ Chí Minh',
'internship',
'fresher',
'4-6 triệu VNĐ',
'<p>Cơ hội thực tập tại VunVen cho các bạn sinh viên đam mê Digital Marketing.</p>
<h3>Mô tả công việc</h3>
<ul>
<li>Hỗ trợ quản lý các kênh Social Media</li>
<li>Viết content cho blog và fanpage</li>
<li>Hỗ trợ chạy campaigns với KOL/Influencer</li>
<li>Phân tích data và báo cáo hiệu quả marketing</li>
</ul>',
'<ul>
<li>Sinh viên năm cuối hoặc mới tốt nghiệp</li>
<li>Đam mê Digital Marketing</li>
<li>Kỹ năng viết tốt</li>
<li>Có thể làm việc full-time trong 3-6 tháng</li>
</ul>',
'<ul>
<li>Trợ cấp thực tập cạnh tranh</li>
<li>Được training và mentoring</li>
<li>Cơ hội trở thành nhân viên chính thức</li>
<li>Môi trường trẻ, năng động</li>
</ul>',
'published', false)
ON CONFLICT (slug) DO NOTHING;

-- Site Settings
INSERT INTO cms_settings (key, value, type, group_name, description, is_public) VALUES
('site_name', 'VunVen', 'text', 'general', 'Tên website', true),
('site_tagline', 'Nền tảng hoàn tiền hàng đầu Việt Nam', 'text', 'general', 'Slogan', true),
('contact_email', 'support@vunven.vn', 'text', 'contact', 'Email hỗ trợ', true),
('contact_hotline', '1900-xxxx', 'text', 'contact', 'Số hotline', true),
('contact_address', '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', 'text', 'contact', 'Địa chỉ văn phòng', true),
('working_hours', 'Thứ 2 - Thứ 6: 8:00 - 18:00\nThứ 7: 8:00 - 12:00', 'text', 'contact', 'Giờ làm việc', true),
('social_facebook', 'https://facebook.com/vunven.vn', 'text', 'social', 'Facebook page', true),
('social_zalo', 'https://zalo.me/vunven', 'text', 'social', 'Zalo OA', true),
('social_tiktok', 'https://tiktok.com/@vunven.vn', 'text', 'social', 'TikTok', true),
('minimum_withdrawal', '50000', 'number', 'payment', 'Số tiền rút tối thiểu', true),
('cashback_rate_display', '60-90%', 'text', 'general', 'Tỷ lệ hoàn tiền hiển thị', true)
ON CONFLICT (key) DO NOTHING;

-- Comments
COMMENT ON TABLE cms_categories IS 'Danh mục cho CMS (FAQ, Blog, Press, Career...)';
COMMENT ON TABLE cms_posts IS 'Bài viết CMS (blog, press, guide)';
COMMENT ON TABLE cms_careers IS 'Vị trí tuyển dụng';
COMMENT ON TABLE cms_partnerships IS 'Đơn đăng ký hợp tác';
COMMENT ON TABLE cms_contacts IS 'Tin nhắn liên hệ';
COMMENT ON TABLE cms_faqs IS 'Câu hỏi thường gặp';
COMMENT ON TABLE cms_settings IS 'Cài đặt website';
