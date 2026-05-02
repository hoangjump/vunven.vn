-- =============================================
-- Dummy Data: Shopee Orders + Cashback Transactions
-- Dùng để test toàn bộ flow cashback platform
-- =============================================
-- 
-- Scenario thiết kế:
-- User 4 (hoangjump2124@gmail.com, REF27LZRZQL): 8 đơn - nhiều trạng thái
-- User 5 (vanhoang.forytb@gmail.com, REF9QFYB91X): 5 đơn - chủ yếu completed
-- User 3 (anhrusian1908@gmail.com, REFOBWE3TTV): 3 đơn - mix pending/completed
-- User 7 (vanhoang.unbox@gmail.com, REFR6NZZWDW): 2 đơn - rejected
-- User 11 (myhuyenne11@gmail.com, REFV5TKA1IU): 2 đơn - mới pending
--
-- Tổng: 20 đơn hàng, nhiều sản phẩm khác nhau
-- =============================================

-- ===== USER 4: hoangjump2124@gmail.com - 8 đơn hàng =====
-- 3 completed (đã cộng xu), 2 pending, 1 rejected, 2 completed (chưa cộng xu)

INSERT INTO shopee_orders (
  user_id, region, order_id, order_sn, tracking_id,
  sub_id1, sub_id2, sub_id3, utm_content,
  item_id, item_name, shop_id, shop_name, quantity,
  item_price, order_amount, currency,
  commission_rate, estimated_commission, actual_commission, final_commission,
  cashback_rate, cashback_amount,
  shopee_status, internal_status,
  order_time, completed_time, confirmed_time,
  category_id, category_name,
  coins_credited, coins_credited_at,
  raw_data, synced_at, created_at, updated_at
) VALUES
-- Đơn 1: iPhone case - COMPLETED + đã cộng xu
(4, 'vn', '230101ABC001', '010125ABCDEF01', 'click_abc001',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10001', 'Ốp lưng iPhone 15 Pro Max silicon trong suốt chống sốc', '100001', 'PhoneCase Official Store', 2,
 89000, 178000, 'VND',
 4.50, 8010, 8010, 8010,
 22.50, 1802.25,
 'completed', 'processed',
 '2026-01-15 10:30:00', '2026-01-18 14:00:00', '2026-01-20 09:00:00',
 '100017', 'Điện thoại & Phụ kiện',
 true, '2026-01-21 10:00:00',
 '{"checkout":{"checkout_id":"100001","checkout_status":"Completed","conversion_status":2},"order":{"order_status":"COMPLETED","display_order_status":2},"item":{"item_status":"RATED","platform_commission_rate":4500},"calculated":{"cashbackRatePercent":22.5,"userRank":"trainee"}}'::jsonb,
 '2026-01-21 09:00:00', '2026-01-15 10:30:00', '2026-01-21 09:00:00'),

-- Đơn 2: Áo thun - COMPLETED + đã cộng xu
(4, 'vn', '230101ABC002', '010125ABCDEF02', 'click_abc002',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10002', 'Áo thun nam cotton oversize form rộng unisex - Local Brand', '100002', 'COOLMATE Official', 1,
 199000, 199000, 'VND',
 5.00, 9950, 9950, 9950,
 21.00, 2089.50,
 'completed', 'processed',
 '2026-01-16 14:20:00', '2026-01-19 10:00:00', '2026-01-21 11:00:00',
 '100011', 'Thời trang nam',
 true, '2026-01-22 08:00:00',
 '{"checkout":{"checkout_id":"100002","checkout_status":"Completed"},"order":{"order_status":"COMPLETED"},"calculated":{"cashbackRatePercent":21,"userRank":"trainee"}}'::jsonb,
 '2026-01-22 07:00:00', '2026-01-16 14:20:00', '2026-01-22 07:00:00'),

-- Đơn 3: Tai nghe - COMPLETED + đã cộng xu
(4, 'vn', '230101ABC003', '010125ABCDEF03', 'click_abc003',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10003', 'Tai nghe Bluetooth TWS chống ồn chủ động ANC', '100003', 'Baseus Official', 1,
 450000, 450000, 'VND',
 3.80, 17100, 17100, 17100,
 20.00, 3420,
 'completed', 'processed',
 '2026-01-20 09:15:00', '2026-01-24 16:00:00', '2026-01-26 10:00:00',
 '100017', 'Điện thoại & Phụ kiện',
 true, '2026-01-27 08:00:00',
 '{"checkout":{"checkout_id":"100003","checkout_status":"Completed"},"order":{"order_status":"RATED"},"calculated":{"cashbackRatePercent":20,"userRank":"trainee"}}'::jsonb,
 '2026-01-27 07:00:00', '2026-01-20 09:15:00', '2026-01-27 07:00:00'),

-- Đơn 4: Bàn phím cơ - PENDING (đang chờ)
(4, 'vn', '230201ABC004', '020125ABCDEF04', 'click_abc004',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10004', 'Bàn phím cơ không dây Royal Kludge RK84 RGB hotswap', '100004', 'Royal Kludge Store', 1,
 890000, 890000, 'VND',
 3.00, 26700, 0, 0,
 23.00, 6141,
 'pending', 'pending',
 '2026-02-05 11:00:00', NULL, NULL,
 '100013', 'Máy tính & Laptop',
 false, NULL,
 '{"checkout":{"checkout_id":"100004","checkout_status":"Waiting for payment","conversion_status":1},"order":{"order_status":"UNPAID"},"calculated":{"cashbackRatePercent":23,"userRank":"trainee"}}'::jsonb,
 '2026-02-06 08:00:00', '2026-02-05 11:00:00', '2026-02-06 08:00:00'),

-- Đơn 5: Chuột gaming - PENDING
(4, 'vn', '230201ABC005', '020125ABCDEF05', 'click_abc005',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10005', 'Chuột gaming Logitech G304 Wireless 12000DPI', '100005', 'Logitech Official Store', 1,
 599000, 599000, 'VND',
 2.50, 14975, 0, 0,
 19.50, 2920.13,
 'pending', 'pending',
 '2026-02-08 15:30:00', NULL, NULL,
 '100013', 'Máy tính & Laptop',
 false, NULL,
 '{"checkout":{"checkout_id":"100005","checkout_status":"Waiting for payment"},"order":{"order_status":"PENDING"},"calculated":{"cashbackRatePercent":19.5,"userRank":"trainee"}}'::jsonb,
 '2026-02-09 08:00:00', '2026-02-08 15:30:00', '2026-02-09 08:00:00'),

-- Đơn 6: Combo mì gói - REJECTED (đã hủy)
(4, 'vn', '230201ABC006', '020125ABCDEF06', 'click_abc006',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10006', 'Combo 30 gói mì Hảo Hảo tôm chua cay', '100006', 'Acecook Official', 3,
 5000, 15000, 'VND',
 6.00, 900, 0, 0,
 25.00, 225,
 'rejected', 'pending',
 '2026-01-25 08:00:00', NULL, NULL,
 '100629', 'Thực phẩm và đồ uống',
 false, NULL,
 '{"checkout":{"checkout_id":"100006","checkout_status":"Invalid"},"order":{"order_status":"CANCEL","cancel_reason":"Buyer cancelled"},"calculated":{"cashbackRatePercent":25,"userRank":"trainee"}}'::jsonb,
 '2026-01-26 08:00:00', '2026-01-25 08:00:00', '2026-01-26 08:00:00'),

-- Đơn 7: Sạc dự phòng - COMPLETED (chưa cộng xu - sẽ được credit khi sync)
(4, 'vn', '230201ABC007', '020125ABCDEF07', 'click_abc007',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '10007', 'Pin sạc dự phòng Anker 10000mAh PD 22.5W', '100007', 'Anker Official Store', 1,
 350000, 350000, 'VND',
 4.00, 14000, 14000, 14000,
 22.00, 3080,
 'completed', 'pending',
 '2026-02-01 12:00:00', '2026-02-05 09:00:00', NULL,
 '100017', 'Điện thoại & Phụ kiện',
 false, NULL,
 '{"checkout":{"checkout_id":"100007","checkout_status":"Completed"},"order":{"order_status":"COMPLETED"},"calculated":{"cashbackRatePercent":22,"userRank":"trainee"}}'::jsonb,
 '2026-02-10 08:00:00', '2026-02-01 12:00:00', '2026-02-10 08:00:00'),

-- Đơn 8: Xúc xích (từ data Shopee gốc) - COMPLETED (chưa cộng xu)
(4, 'vn', '230201ABC008', '260202KBCV2QCM', 'a57d5434c0351e1a84b1ca3b02886752',
 'VunVen', 'REF27LZRZQL', NULL, 'VunVen----REF27LZRZQL',
 '29241565564', '[Combo 2Kg] Xúc xích tiệt trùng ăn liền Bếp Ngon chất lượng', '1414645948', 'Nhà phân phối Harico.', 2,
 155000, 257300, 'VND',
 3.50, 9005.50, 9005.50, 9005.50,
 20.50, 1846.13,
 'completed', 'pending',
 '2026-02-03 14:51:18', '2026-02-06 08:31:19', NULL,
 '100629', 'Thực phẩm và đồ uống',
 false, NULL,
 '{"checkout":{"checkout_id":"223665078291914","checkout_status":"Waiting for payment","checkout_status_app":1,"conversion_status":2,"user_status":"Existing","device":"App","attribution_type":2,"gross_commission":0,"estimated_total_commission":0},"order":{"order_status":"COMPLETED","display_order_status":2,"shopee_order_status":2},"item":{"item_status":"RATED","display_item_status":"Completed","affiliate_item_status":2,"platform_commission_rate":0,"brand_commission_rate":0},"calculated":{"cashbackRatePercent":20.5,"userRank":"trainee","isExistingRate":false}}'::jsonb,
 '2026-02-10 08:00:00', '2026-02-03 14:51:18', '2026-02-10 08:00:00');

-- ===== USER 5: vanhoang.forytb@gmail.com - 5 đơn hàng (chủ yếu completed) =====

INSERT INTO shopee_orders (
  user_id, region, order_id, order_sn, tracking_id,
  sub_id1, sub_id2, sub_id3, utm_content,
  item_id, item_name, shop_id, shop_name, quantity,
  item_price, order_amount, currency,
  commission_rate, estimated_commission, actual_commission, final_commission,
  cashback_rate, cashback_amount,
  shopee_status, internal_status,
  order_time, completed_time, confirmed_time,
  category_id, category_name,
  coins_credited, coins_credited_at,
  raw_data, synced_at, created_at, updated_at
) VALUES
-- Đơn 1: Kem chống nắng - COMPLETED + đã cộng xu
(5, 'vn', '230101DEF001', '010125DEF00101', 'click_def001',
 'VunVen', 'REF9QFYB91X', NULL, 'VunVen----REF9QFYB91X',
 '20001', 'Kem chống nắng Skin1004 Madagascar Centella SPF50+ PA++++', '200001', 'Skin1004 Official', 1,
 285000, 285000, 'VND',
 5.50, 15675, 15675, 15675,
 24.00, 3762,
 'completed', 'processed',
 '2026-01-10 09:00:00', '2026-01-14 16:00:00', '2026-01-16 10:00:00',
 '100006', 'Sức khỏe & Sắc đẹp',
 true, '2026-01-17 08:00:00',
 '{"calculated":{"cashbackRatePercent":24,"userRank":"trainee"}}'::jsonb,
 '2026-01-17 07:00:00', '2026-01-10 09:00:00', '2026-01-17 07:00:00'),

-- Đơn 2: Toner - COMPLETED + đã cộng xu  
(5, 'vn', '230101DEF002', '010125DEF00102', 'click_def002',
 'VunVen', 'REF9QFYB91X', NULL, 'VunVen----REF9QFYB91X',
 '20002', 'Nước hoa hồng Some By Mi AHA BHA PHA 30 Days Miracle Toner', '200002', 'Some By Mi Official', 1,
 189000, 189000, 'VND',
 6.00, 11340, 11340, 11340,
 21.50, 2438.10,
 'completed', 'processed',
 '2026-01-12 14:30:00', '2026-01-16 09:00:00', '2026-01-18 10:00:00',
 '100006', 'Sức khỏe & Sắc đẹp',
 true, '2026-01-19 08:00:00',
 '{"calculated":{"cashbackRatePercent":21.5,"userRank":"trainee"}}'::jsonb,
 '2026-01-19 07:00:00', '2026-01-12 14:30:00', '2026-01-19 07:00:00'),

-- Đơn 3: Serum - COMPLETED + đã cộng xu
(5, 'vn', '230101DEF003', '010125DEF00103', 'click_def003',
 'VunVen', 'REF9QFYB91X', NULL, 'VunVen----REF9QFYB91X',
 '20003', 'Serum Vitamin C Melano CC Rohto dưỡng trắng', '200003', 'Rohto Official Store', 1,
 159000, 159000, 'VND',
 5.00, 7950, 7950, 7950,
 23.00, 1828.50,
 'completed', 'processed',
 '2026-01-18 11:00:00', '2026-01-22 15:00:00', '2026-01-24 10:00:00',
 '100006', 'Sức khỏe & Sắc đẹp',
 true, '2026-01-25 08:00:00',
 '{"calculated":{"cashbackRatePercent":23,"userRank":"trainee"}}'::jsonb,
 '2026-01-25 07:00:00', '2026-01-18 11:00:00', '2026-01-25 07:00:00'),

-- Đơn 4: Bộ skincare - COMPLETED (chưa cộng xu)
(5, 'vn', '230201DEF004', '020125DEF00104', 'click_def004',
 'VunVen', 'REF9QFYB91X', NULL, 'VunVen----REF9QFYB91X',
 '20004', 'Bộ skincare COSRX Full Fit Propolis Honey 3-Step', '200004', 'COSRX Official Store', 1,
 699000, 699000, 'VND',
 4.50, 31455, 31455, 31455,
 20.00, 6291,
 'completed', 'pending',
 '2026-02-02 10:00:00', '2026-02-07 14:00:00', NULL,
 '100006', 'Sức khỏe & Sắc đẹp',
 false, NULL,
 '{"calculated":{"cashbackRatePercent":20,"userRank":"trainee"}}'::jsonb,
 '2026-02-10 07:00:00', '2026-02-02 10:00:00', '2026-02-10 07:00:00'),

-- Đơn 5: Mặt nạ - PENDING
(5, 'vn', '230201DEF005', '020125DEF00105', 'click_def005',
 'VunVen', 'REF9QFYB91X', NULL, 'VunVen----REF9QFYB91X',
 '20005', 'Combo 10 miếng mặt nạ Mediheal N.M.F Aquaring Ampoule', '200005', 'Mediheal Official', 10,
 35000, 350000, 'VND',
 5.50, 19250, 0, 0,
 22.00, 4235,
 'pending', 'pending',
 '2026-02-10 16:00:00', NULL, NULL,
 '100006', 'Sức khỏe & Sắc đẹp',
 false, NULL,
 '{"calculated":{"cashbackRatePercent":22,"userRank":"trainee"}}'::jsonb,
 '2026-02-11 07:00:00', '2026-02-10 16:00:00', '2026-02-11 07:00:00');

-- ===== USER 3: anhrusian1908@gmail.com - 3 đơn hàng =====

INSERT INTO shopee_orders (
  user_id, region, order_id, order_sn, tracking_id,
  sub_id1, sub_id2, sub_id3, utm_content,
  item_id, item_name, shop_id, shop_name, quantity,
  item_price, order_amount, currency,
  commission_rate, estimated_commission, actual_commission, final_commission,
  cashback_rate, cashback_amount,
  shopee_status, internal_status,
  order_time, completed_time, confirmed_time,
  category_id, category_name,
  coins_credited, coins_credited_at,
  raw_data, synced_at, created_at, updated_at
) VALUES
-- Đơn 1: Giày thể thao - COMPLETED + đã cộng xu
(3, 'vn', '230101GHI001', '010125GHI00101', 'click_ghi001',
 'VunVen', 'REFOBWE3TTV', NULL, 'VunVen----REFOBWE3TTV',
 '30001', 'Giày thể thao Nike Air Force 1 Low White', '300001', 'Nike Official Store VN', 1,
 2800000, 2800000, 'VND',
 2.00, 56000, 56000, 56000,
 18.50, 10360,
 'completed', 'processed',
 '2026-01-08 15:00:00', '2026-01-13 12:00:00', '2026-01-15 09:00:00',
 '100012', 'Giày dép',
 true, '2026-01-16 08:00:00',
 '{"calculated":{"cashbackRatePercent":18.5,"userRank":"trainee"}}'::jsonb,
 '2026-01-16 07:00:00', '2026-01-08 15:00:00', '2026-01-16 07:00:00'),

-- Đơn 2: Quần jean - PENDING
(3, 'vn', '230201GHI002', '020125GHI00102', 'click_ghi002',
 'VunVen', 'REFOBWE3TTV', NULL, 'VunVen----REFOBWE3TTV',
 '30002', 'Quần jean nam slim fit rách gối phong cách Hàn Quốc', '300002', 'KStyleMen Store', 1,
 299000, 299000, 'VND',
 5.00, 14950, 0, 0,
 24.50, 3662.75,
 'pending', 'pending',
 '2026-02-07 13:00:00', NULL, NULL,
 '100011', 'Thời trang nam',
 false, NULL,
 '{"calculated":{"cashbackRatePercent":24.5,"userRank":"trainee"}}'::jsonb,
 '2026-02-08 07:00:00', '2026-02-07 13:00:00', '2026-02-08 07:00:00'),

-- Đơn 3: Balo laptop - COMPLETED (chưa cộng xu)
(3, 'vn', '230201GHI003', '020125GHI00103', 'click_ghi003',
 'VunVen', 'REFOBWE3TTV', NULL, 'VunVen----REFOBWE3TTV',
 '30003', 'Balo laptop 15.6 inch chống nước MARK RYDEN', '300003', 'MARK RYDEN Official', 1,
 650000, 650000, 'VND',
 3.00, 19500, 19500, 19500,
 21.00, 4095,
 'completed', 'pending',
 '2026-02-03 10:00:00', '2026-02-08 14:00:00', NULL,
 '100014', 'Túi & Ví',
 false, NULL,
 '{"calculated":{"cashbackRatePercent":21,"userRank":"trainee"}}'::jsonb,
 '2026-02-10 07:00:00', '2026-02-03 10:00:00', '2026-02-10 07:00:00');

-- ===== USER 7: vanhoang.unbox@gmail.com - 2 đơn bị rejected =====

INSERT INTO shopee_orders (
  user_id, region, order_id, order_sn, tracking_id,
  sub_id1, sub_id2, sub_id3, utm_content,
  item_id, item_name, shop_id, shop_name, quantity,
  item_price, order_amount, currency,
  commission_rate, estimated_commission, actual_commission, final_commission,
  cashback_rate, cashback_amount,
  shopee_status, internal_status,
  order_time, completed_time, confirmed_time,
  category_id, category_name,
  coins_credited, coins_credited_at,
  raw_data, synced_at, created_at, updated_at
) VALUES
-- Đơn 1: Laptop - REJECTED (hủy đơn)
(7, 'vn', '230201JKL001', '020125JKL00101', 'click_jkl001',
 'VunVen', 'REFR6NZZWDW', NULL, 'VunVen----REFR6NZZWDW',
 '40001', 'Laptop ASUS Vivobook 15 OLED i5 12500H 16GB RAM', '400001', 'ASUS Official Store', 1,
 15990000, 15990000, 'VND',
 1.50, 239850, 0, 0,
 19.00, 45571.50,
 'rejected', 'pending',
 '2026-01-28 09:00:00', NULL, NULL,
 '100013', 'Máy tính & Laptop',
 false, NULL,
 '{"checkout":{"checkout_status":"Invalid"},"order":{"order_status":"CANCEL","cancel_reason":"Fraud detected"},"calculated":{"cashbackRatePercent":19,"userRank":"trainee"}}'::jsonb,
 '2026-01-30 07:00:00', '2026-01-28 09:00:00', '2026-01-30 07:00:00'),

-- Đơn 2: Màn hình - REJECTED (hoàn hàng)
(7, 'vn', '230201JKL002', '020125JKL00102', 'click_jkl002',
 'VunVen', 'REFR6NZZWDW', NULL, 'VunVen----REFR6NZZWDW',
 '40002', 'Màn hình Samsung 27 inch 4K UHD IPS', '400002', 'Samsung Official Store', 1,
 6990000, 6990000, 'VND',
 1.00, 69900, 0, 0,
 20.00, 13980,
 'rejected', 'pending',
 '2026-02-01 11:00:00', NULL, NULL,
 '100013', 'Máy tính & Laptop',
 false, NULL,
 '{"checkout":{"checkout_status":"Invalid"},"order":{"order_status":"CANCEL","cancel_reason":"Returned by buyer"},"calculated":{"cashbackRatePercent":20,"userRank":"trainee"}}'::jsonb,
 '2026-02-05 07:00:00', '2026-02-01 11:00:00', '2026-02-05 07:00:00');

-- ===== USER 11: myhuyenne11@gmail.com - 2 đơn mới =====

INSERT INTO shopee_orders (
  user_id, region, order_id, order_sn, tracking_id,
  sub_id1, sub_id2, sub_id3, utm_content,
  item_id, item_name, shop_id, shop_name, quantity,
  item_price, order_amount, currency,
  commission_rate, estimated_commission, actual_commission, final_commission,
  cashback_rate, cashback_amount,
  shopee_status, internal_status,
  order_time, completed_time, confirmed_time,
  category_id, category_name,
  coins_credited, coins_credited_at,
  raw_data, synced_at, created_at, updated_at
) VALUES
-- Đơn 1: Đèn bàn - PENDING
(11, 'vn', '230201MNO001', '020125MNO00101', 'click_mno001',
 'VunVen', 'REFV5TKA1IU', NULL, 'VunVen----REFV5TKA1IU',
 '50001', 'Đèn bàn học LED chống cận thị Xiaomi', '500001', 'Xiaomi Official Store', 1,
 299000, 299000, 'VND',
 4.00, 11960, 0, 0,
 26.00, 3109.60,
 'pending', 'pending',
 '2026-02-11 10:00:00', NULL, NULL,
 '100015', 'Nhà cửa & Đời sống',
 false, NULL,
 '{"calculated":{"cashbackRatePercent":26,"userRank":"trainee"}}'::jsonb,
 '2026-02-12 07:00:00', '2026-02-11 10:00:00', '2026-02-12 07:00:00'),

-- Đơn 2: Bình giữ nhiệt - PENDING
(11, 'vn', '230201MNO002', '020125MNO00102', 'click_mno002',
 'VunVen', 'REFV5TKA1IU', NULL, 'VunVen----REFV5TKA1IU',
 '50002', 'Bình giữ nhiệt inox 500ml Lock&Lock', '500002', 'Lock&Lock Official', 1,
 189000, 189000, 'VND',
 5.50, 10395, 0, 0,
 23.50, 2442.83,
 'pending', 'pending',
 '2026-02-12 08:30:00', NULL, NULL,
 '100015', 'Nhà cửa & Đời sống',
 false, NULL,
 '{"calculated":{"cashbackRatePercent":23.5,"userRank":"trainee"}}'::jsonb,
 '2026-02-13 07:00:00', '2026-02-12 08:30:00', '2026-02-13 07:00:00');

-- =============================================
-- Cashback Transactions (cho các đơn đã completed + credited)
-- =============================================

INSERT INTO cashback_transactions (
  user_id, merchant_id, order_id, order_amount, cashback_amount,
  status, purchase_date, confirmed_date, approved_date,
  created_at, updated_at
) VALUES
-- User 4: 3 đơn completed
(4, 1, '230101ABC001', 178000, 1802.25, 'approved', '2026-01-15 10:30:00', '2026-01-20 09:00:00', '2026-01-21 10:00:00', '2026-01-15 10:30:00', '2026-01-21 10:00:00'),
(4, 1, '230101ABC002', 199000, 2089.50, 'approved', '2026-01-16 14:20:00', '2026-01-21 11:00:00', '2026-01-22 08:00:00', '2026-01-16 14:20:00', '2026-01-22 08:00:00'),
(4, 1, '230101ABC003', 450000, 3420.00, 'approved', '2026-01-20 09:15:00', '2026-01-26 10:00:00', '2026-01-27 08:00:00', '2026-01-20 09:15:00', '2026-01-27 08:00:00'),

-- User 5: 3 đơn completed
(5, 1, '230101DEF001', 285000, 3762.00, 'approved', '2026-01-10 09:00:00', '2026-01-16 10:00:00', '2026-01-17 08:00:00', '2026-01-10 09:00:00', '2026-01-17 08:00:00'),
(5, 1, '230101DEF002', 189000, 2438.10, 'approved', '2026-01-12 14:30:00', '2026-01-18 10:00:00', '2026-01-19 08:00:00', '2026-01-12 14:30:00', '2026-01-19 08:00:00'),
(5, 1, '230101DEF003', 159000, 1828.50, 'approved', '2026-01-18 11:00:00', '2026-01-24 10:00:00', '2026-01-25 08:00:00', '2026-01-18 11:00:00', '2026-01-25 08:00:00'),

-- User 3: 1 đơn completed
(3, 1, '230101GHI001', 2800000, 10360.00, 'approved', '2026-01-08 15:00:00', '2026-01-15 09:00:00', '2026-01-16 08:00:00', '2026-01-08 15:00:00', '2026-01-16 08:00:00'),

-- Pending transactions (chờ xác nhận)
(4, 1, '230201ABC004', 890000, 6141.00, 'pending', '2026-02-05 11:00:00', NULL, NULL, '2026-02-05 11:00:00', '2026-02-05 11:00:00'),
(4, 1, '230201ABC005', 599000, 2920.13, 'pending', '2026-02-08 15:30:00', NULL, NULL, '2026-02-08 15:30:00', '2026-02-08 15:30:00'),
(5, 1, '230201DEF005', 350000, 4235.00, 'pending', '2026-02-10 16:00:00', NULL, NULL, '2026-02-10 16:00:00', '2026-02-10 16:00:00'),
(3, 1, '230201GHI002', 299000, 3662.75, 'pending', '2026-02-07 13:00:00', NULL, NULL, '2026-02-07 13:00:00', '2026-02-07 13:00:00'),
(11, 1, '230201MNO001', 299000, 3109.60, 'pending', '2026-02-11 10:00:00', NULL, NULL, '2026-02-11 10:00:00', '2026-02-11 10:00:00'),
(11, 1, '230201MNO002', 189000, 2442.83, 'pending', '2026-02-12 08:30:00', NULL, NULL, '2026-02-12 08:30:00', '2026-02-12 08:30:00');

-- =============================================
-- Update user balances (xu) cho các đơn đã approved
-- =============================================
-- User 4: 1802.25 + 2089.50 + 3420 = 7311.75 xu
UPDATE users SET balance = 7311.75 WHERE user_id = 4;

-- User 5: 3762 + 2438.10 + 1828.50 = 8028.60 xu
UPDATE users SET balance = 8028.60 WHERE user_id = 5;

-- User 3: 10360 xu
UPDATE users SET balance = 10360.00 WHERE user_id = 3;

-- =============================================
-- Verify
-- =============================================
-- SELECT 'Shopee Orders' as table_name, COUNT(*) as count FROM shopee_orders
-- UNION ALL
-- SELECT 'Cashback Transactions', COUNT(*) FROM cashback_transactions
-- UNION ALL
-- SELECT 'Users with balance > 0', COUNT(*) FROM users WHERE balance > 0;
