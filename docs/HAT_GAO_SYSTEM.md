# Hệ thống Hạt gạo

## Tổng quan

Hạt gạo là đơn vị điểm thưởng hiển thị cho người dùng Vun Vén. Backend vẫn giữ một số tên bảng, trường và endpoint cũ như `coin_*` hoặc `/coins/*` để không phá API, nhưng toàn bộ wording public phải dùng `hạt gạo`, `hạt gạo thưởng` và `đổi thưởng`.

> Public wording: dùng “hạt gạo”. Internal/API legacy: giữ `coins`, `coinBalance`, `coin_*`, `/coins/*` cho tới khi có migration đổi tên chính thức.

Mục tiêu:
- Tạo cảm giác tích lũy mua sắm, không dùng ngôn ngữ tài chính trực diện.
- Giữ core xử lý hoa hồng, đơn hàng, điểm thưởng và đổi thưởng ổn định.
- Cho phép admin cấu hình tỷ lệ quy đổi, thưởng nhiệm vụ, giới thiệu và quà đổi.

## Tỷ lệ mặc định

| Tỷ lệ | Giá trị | Giải thích |
|-------|---------|------------|
| Reward rate | 1 hạt gạo = 21.74 VND | Khi đơn mua sắm được duyệt |
| Exchange rate | 1 hạt gạo = 20.00 VND | Khi người dùng đổi thưởng |
| Voucher rate | 1 hạt gạo = 22.70 VND | Khi người dùng đổi voucher/quà |

## Phân chia hoa hồng

- **Nền tảng giữ**: 60%
- **Người dùng nhận**: 40%

Ví dụ:

Hoa hồng từ đối tác: 100,000đ
- Nền tảng giữ: 60,000đ
- Người dùng nhận: 40,000đ
- Quy đổi hiển thị: 40,000 ÷ 21.74 = **1,839 hạt gạo**

Khi người dùng đổi thưởng: 1,839 hạt gạo × 20 = **36,780đ**

## Database Schema

### Bảng `coin_config`

```sql
CREATE TABLE coin_config (
  id SERIAL PRIMARY KEY,
  cashback_rate DECIMAL(10,4) DEFAULT 21.74,
  withdraw_rate DECIMAL(10,4) DEFAULT 20.00,
  voucher_rate DECIMAL(10,4) DEFAULT 22.70,
  min_withdraw_coins DECIMAL(15,2) DEFAULT 500,
  platform_commission_percent INT DEFAULT 60,
  user_commission_percent INT DEFAULT 40,
  referral_bonus_coins DECIMAL(15,2) DEFAULT 10,
  referee_bonus_coins DECIMAL(15,2) DEFAULT 5,
  is_active BOOLEAN DEFAULT true
);
```

### Bảng `coin_transactions`

```sql
CREATE TABLE coin_transactions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(user_id),
  amount DECIMAL(15,2) NOT NULL,
  type VARCHAR(20) NOT NULL,
  balance_before DECIMAL(15,2),
  balance_after DECIMAL(15,2),
  rate_applied DECIMAL(10,4),
  vnd_equivalent DECIMAL(15,2),
  reference_type VARCHAR(50),
  reference_id VARCHAR(100),
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Transaction Types

- `cashback`: Hạt gạo từ mua sắm.
- `withdraw`: Yêu cầu đổi thưởng.
- `redeem`: Đổi voucher/quà.
- `bonus`: Thưởng từ hệ thống.
- `referral`: Thưởng giới thiệu.
- `referee`: Thưởng được giới thiệu.
- `adjustment`: Admin điều chỉnh.
- `migration`: Chuyển từ số dư cũ.

## API Endpoints

Tên endpoint giữ nguyên để tương thích hệ thống hiện tại.

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/coins/config` | Lấy cấu hình tỷ lệ |
| GET | `/coins/balance` | Lấy số dư hạt gạo |
| GET | `/coins/calculate?vnd=X` | Tính hạt gạo từ VND |
| GET | `/coins/transactions` | Lịch sử hạt gạo |
| POST | `/coins/withdraw` | Tạo yêu cầu đổi thưởng |
| PUT | `/coins/config` | Admin cập nhật cấu hình |
| GET | `/coins/stats` | Admin xem thống kê |
| POST | `/coins/add` | Admin cộng hạt gạo |
| POST | `/coins/deduct` | Admin trừ hạt gạo |

## Frontend

Public UI phải dùng:
- `hạt gạo`
- `hạt gạo thưởng`
- `đổi thưởng`
- `link nhận hạt gạo`
- `đơn tích hạt gạo`

Public UI không dùng:
- Tên đơn vị điểm cũ.
- Ngôn ngữ đổi điểm mang sắc thái tài chính trực diện.
- Wording thương hiệu cũ.

## Migration Guide

Khi cần chuyển số dư cũ:

```bash
POST /coins/migrate?userId=123
```

Batch migration:

```sql
SELECT migrate_balance_to_coins(user_id, 21.74)
FROM users
WHERE balance > 0 AND coin_balance = 0;
```

## Roadmap

- [x] Core hạt gạo.
- [ ] Đổi thưởng/voucher.
- [ ] Daily check-in bonus.
- [ ] Lucky wheel/minigame.
- [ ] Hết hạn hạt gạo theo chính sách.
