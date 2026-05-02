-- Tạo bài viết blog mẫu
INSERT INTO cms_posts (category_id, slug, title, excerpt, content, featured_image, type, status, author_id, view_count, is_featured, published_at, meta_title, meta_description)
VALUES 
(11, 'cach-nhan-cashback-shopee-2026', 
 '5 Cách nhận Cashback tối đa khi mua sắm Shopee 2026', 
 'Bí quyết để nhận hoàn tiền cao nhất khi mua hàng trên Shopee thông qua Vun Vén.',
 '<h2>1. Luôn truy cập Shopee qua Vun Vén</h2>
<p>Đây là bước quan trọng nhất! Khi bạn click vào link sản phẩm Shopee thông qua <strong>Vun Vén</strong>, hệ thống sẽ tự động tracking và ghi nhận cashback cho bạn.</p>

<h2>2. Kết hợp với mã giảm giá Shopee</h2>
<p>Tin vui là bạn có thể sử dụng <em>đồng thời</em> mã giảm giá của Shopee và vẫn nhận được cashback từ Vun Vén. Double saving!</p>
<ul>
  <li>Voucher freeship</li>
  <li>Mã giảm giá shop</li>
  <li>Flash sale</li>
</ul>

<h2>3. Chờ đơn hàng hoàn tất</h2>
<p>Cashback sẽ được xác nhận sau khi đơn hàng giao thành công và hết thời gian đổi trả (thường 7-15 ngày).</p>

<h2>4. Kiểm tra tỷ lệ cashback</h2>
<p>Mỗi danh mục sản phẩm có tỷ lệ cashback khác nhau:</p>
<ul>
  <li>Thời trang: lên đến <strong>8%</strong></li>
  <li>Điện tử: lên đến <strong>3%</strong></li>
  <li>Làm đẹp: lên đến <strong>10%</strong></li>
</ul>

<h2>5. Rút tiền dễ dàng</h2>
<p>Khi số dư đạt <strong>10.000đ</strong>, bạn có thể đổi thưởng về tài khoản ngân hàng chỉ trong 24h!</p>',
 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800',
 'blog', 'published', 1, 156, true, NOW(),
 '5 Cách nhận Cashback tối đa Shopee 2026 | Vun Vén',
 'Hướng dẫn chi tiết cách nhận hoàn tiền cao nhất khi mua hàng Shopee.'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO cms_posts (category_id, slug, title, excerpt, content, featured_image, type, status, author_id, view_count, is_featured, published_at, meta_title, meta_description)
VALUES 
(11, 'so-sanh-vunven-vs-shopback',
 'So sánh Vun Vén vs ShopBack: Đâu là lựa chọn tốt hơn?',
 'Phân tích chi tiết ưu nhược điểm của 2 nền tảng cashback phổ biến nhất Việt Nam.',
 '<h2>Giới thiệu</h2>
<p>Vun Vén và ShopBack là 2 nền tảng cashback được nhiều người Việt sử dụng nhất hiện nay.</p>

<h2>Tỷ lệ Cashback</h2>
<p><strong>Vun Vén:</strong> Shopee lên đến 10%, Lazada 8%, Tiki 6%</p>
<p><strong>ShopBack:</strong> Shopee 6%, Lazada 5%, Tiki 4%</p>

<h2>Mức rút tối thiểu</h2>
<ul>
  <li><strong>Vun Vén:</strong> 10.000đ - Rất thấp, phù hợp người mới</li>
  <li><strong>ShopBack:</strong> 50.000đ</li>
</ul>

<h2>Kết luận</h2>
<p>Vun Vén là lựa chọn tốt hơn cho người Việt với tỷ lệ cashback cao hơn!</p>',
 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=800',
 'blog', 'published', 1, 89, false, NOW() - INTERVAL '2 days',
 'So sánh Vun Vén vs ShopBack 2026',
 'So sánh chi tiết Vun Vén và ShopBack về tỷ lệ cashback.'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO cms_posts (category_id, slug, title, excerpt, content, featured_image, type, status, author_id, view_count, is_featured, published_at, meta_title, meta_description)
VALUES 
(11, 'huong-dan-kiem-tra-don-hang-tracking',
 'Cách kiểm tra đơn hàng đã được tracking Cashback chưa',
 'Hướng dẫn chi tiết cách xem lịch sử đơn hàng và trạng thái cashback trên Vun Vén.',
 '<h2>Bước 1: Đăng nhập tài khoản</h2>
<p>Truy cập <a href="https://vunven.vn">vunven.vn</a> và đăng nhập vào tài khoản của bạn.</p>

<h2>Bước 2: Vào mục Lịch sử giao dịch</h2>
<p>Click vào avatar và chọn "Lịch sử giao dịch" hoặc truy cập Dashboard.</p>

<h2>Bước 3: Kiểm tra trạng thái</h2>
<p>Mỗi đơn hàng sẽ có trạng thái:</p>
<ul>
  <li><strong>Chờ xác nhận:</strong> Đơn hàng đang được xử lý</li>
  <li><strong>Đã xác nhận:</strong> Cashback đã được ghi nhận</li>
  <li><strong>Bị hủy:</strong> Đơn hàng bị hủy hoặc hoàn trả</li>
</ul>

<h2>Lưu ý quan trọng</h2>
<p>Thời gian xác nhận cashback thường từ <strong>7-30 ngày</strong> tùy từng merchant.</p>',
 'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=800',
 'blog', 'published', 1, 234, true, NOW() - INTERVAL '1 day',
 'Hướng dẫn kiểm tra đơn hàng tracking Cashback',
 'Cách kiểm tra xem đơn hàng của bạn đã được ghi nhận cashback chưa.'
)
ON CONFLICT (slug) DO NOTHING;
