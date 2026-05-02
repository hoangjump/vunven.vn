-- =============================================
-- SEED DATA: Categories
-- =============================================

INSERT INTO categories (category_name, slug, icon_url, display_order, is_active) VALUES
('E-commerce', 'e-commerce', '/icons/shopping.svg', 1, true),
('Fashion', 'fashion', '/icons/fashion.svg', 2, true),
('Electronics', 'electronics', '/icons/electronics.svg', 3, true),
('Travel', 'travel', '/icons/travel.svg', 4, true),
('Food & Beverage', 'food-beverage', '/icons/food.svg', 5, true),
('Health & Beauty', 'health-beauty', '/icons/beauty.svg', 6, true),
('Finance & Banking', 'finance-banking', '/icons/finance.svg', 7, true),
('Entertainment', 'entertainment', '/icons/entertainment.svg', 8, true),
('Education', 'education', '/icons/education.svg', 9, true),
('Services', 'services', '/icons/services.svg', 10, true);

-- =============================================
-- SEED DATA: Merchants
-- =============================================

INSERT INTO merchants (merchant_name, logo_url, description, website_url, category_id, commission_rate, is_active, is_featured) VALUES
-- E-commerce
('Shopee', '/logos/shopee.png', 'Sàn thương mại điện tử hàng đầu Đông Nam Á', 'https://shopee.vn', 1, 5.00, true, true),
('Lazada', '/logos/lazada.png', 'Mua sắm trực tuyến giá tốt', 'https://lazada.vn', 1, 4.50, true, true),
('Tiki', '/logos/tiki.png', 'Thương mại điện tử Việt Nam', 'https://tiki.vn', 1, 4.00, true, true),
('Sendo', '/logos/sendo.png', 'Sàn TMĐT Việt Nam', 'https://sendo.vn', 1, 3.50, true, false),

-- Fashion
('Zalora', '/logos/zalora.png', 'Thời trang trực tuyến', 'https://zalora.vn', 2, 8.00, true, true),
('ASOS', '/logos/asos.png', 'Fashion & Beauty Online', 'https://asos.com', 2, 7.00, true, false),
('Uniqlo', '/logos/uniqlo.png', 'LifeWear for All', 'https://uniqlo.com/vn', 2, 3.00, true, false),

-- Electronics
('CellphoneS', '/logos/cellphones.png', 'Điện thoại - Laptop - Phụ kiện', 'https://cellphones.com.vn', 3, 2.00, true, true),
('Điện máy Xanh', '/logos/dienmayxanh.png', 'Siêu thị điện máy', 'https://dienmayxanh.com', 3, 1.50, true, false),
('FPT Shop', '/logos/fptshop.png', 'Chuỗi bán lẻ công nghệ', 'https://fptshop.com.vn', 3, 1.80, true, false),

-- Travel
('Agoda', '/logos/agoda.png', 'Đặt phòng khách sạn', 'https://agoda.com', 4, 6.00, true, true),
('Booking.com', '/logos/booking.png', 'Book hotels worldwide', 'https://booking.com', 4, 5.50, true, true),
('Traveloka', '/logos/traveloka.png', 'Vé máy bay & Khách sạn', 'https://traveloka.com/vi-vn', 4, 3.00, true, false),
('VNTrip', '/logos/vntrip.png', 'Du lịch Việt Nam', 'https://vntrip.vn', 4, 4.00, true, false),

-- Food & Beverage  
('GrabFood', '/logos/grabfood.png', 'Đặt đồ ăn online', 'https://food.grab.com/vn', 5, 2.00, true, true),
('ShopeeFood', '/logos/shopeefood.png', 'Giao đồ ăn nhanh', 'https://shopeefood.vn', 5, 2.50, true, false),

-- Health & Beauty
('Guardian', '/logos/guardian.png', 'Sức khỏe & Sắc đẹp', 'https://guardian.com.vn', 6, 5.00, true, false),
('Watsons', '/logos/watsons.png', 'Cửa hàng chăm sóc sức khỏe', 'https://watsons.vn', 6, 4.50, true, false),

-- Finance
('MoMo', '/logos/momo.png', 'Ví điện tử', 'https://momo.vn', 7, 1.00, true, true),
('ZaloPay', '/logos/zalopay.png', 'Thanh toán điện tử', 'https://zalopay.vn', 7, 1.00, true, false);

-- =============================================
-- SEED DATA: Cashback Offers
-- =============================================

INSERT INTO cashback_offers (merchant_id, offer_title, cashback_rate, cashback_type, max_cashback, start_date, end_date, is_active, terms_conditions) VALUES
-- Shopee offers
(1, 'Hoàn tiền Shopee Mall', 5.00, 'percentage', 200000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho đơn hàng từ Shopee Mall. Không áp dụng cho voucher và thẻ nạp.'),
(1, 'Hoàn tiền chợ Shopee', 3.00, 'percentage', 100000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho đơn hàng từ shop thường. Không áp dụng cho voucher.'),

-- Lazada offers
(2, 'Hoàn tiền Lazada', 4.50, 'percentage', 150000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho tất cả đơn hàng. Không bao gồm phí vận chuyển.'),

-- Tiki offers  
(3, 'Hoàn tiền TikiNOW', 4.00, 'percentage', 100000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho đơn hàng TikiNOW. Hoàn tiền sau 30 ngày.'),

-- Zalora offers
(5, 'Thời trang hoàn tiền', 8.00, 'percentage', 300000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho tất cả sản phẩm. Không áp dụng khi dùng mã giảm giá.'),

-- CellphoneS offers
(8, 'Điện thoại hoàn tiền', 2.00, 'percentage', 500000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho điện thoại, máy tính bảng. Không áp dụng cho phụ kiện.'),

-- Agoda offers
(11, 'Đặt phòng hoàn tiền', 6.00, 'percentage', 1000000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho đặt phòng khách sạn tại Việt Nam và quốc tế.'),

-- Booking.com offers
(12, 'Hotel Cashback', 5.50, 'percentage', 800000, '2026-01-01', '2026-12-31', true, 'Apply to all hotel bookings. Cashback after checkout.'),

-- GrabFood offers
(15, 'Ăn uống hoàn tiền', 2.00, 'percentage', 50000, '2026-01-01', '2026-12-31', true, 'Áp dụng cho đơn hàng từ 50,000đ. Không áp dụng khi dùng mã giảm giá.');

-- =============================================
-- SEED DATA: Admin user (password: Admin@123)
-- =============================================

INSERT INTO admins (username, password_hash, full_name, email, role) VALUES
('admin', '$2b$10$5dwsS5snIRlKu8ka3r3yVOZ.Ye/yXz9Q7bH7HkIjKzBZvCRfE9LJq', 'System Admin', 'admin@cashback.com', 'super_admin');
