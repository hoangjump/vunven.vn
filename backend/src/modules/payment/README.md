# Payment Module

Hệ thống tích hợp PayOS payment gateway vào nền tảng Tiên Vệ.

## Cài đặt

```bash
npm install @payos/node
```

## Cấu hình Environment Variables

Thêm vào `.env`:

```env
PAYOS_CLIENT_ID=your_client_id_here
PAYOS_API_KEY=your_api_key_here
PAYOS_CHECKSUM_KEY=your_checksum_key_here
PAYOS_WEBHOOK_URL=https://api.vunven.vn/api/v1/payment/webhook
```

Lấy credentials từ: https://payos.vn/merchant/settings

## Sử dụng

### 1. Tạo link thanh toán (Frontend)

```typescript
const response = await fetch('https://api.vunven.vn/api/v1/payment/create', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({
    amount: 100000,
    description: 'Nạp 100.000đ',
    paymentType: 'NAP_TIEN',
  }),
});

const { checkoutUrl, orderCode } = await response.json();
```

### 2. Nhúng PayOS Embedded Form

```typescript
import { usePayOS } from '@payos/payos-checkout';

const { open, exit } = usePayOS({
  RETURN_URL: 'https://vunven.vn/payment/success',
  ELEMENT_ID: 'payos-container',
  CHECKOUT_URL: checkoutUrl,
  embedded: true,
  onSuccess: (event) => {
    console.log('Payment successful!', event);
  },
});

// Mở form thanh toán
open();

// Đóng form
exit();
```

### 3. Xử lý Webhook

Webhook được tự động gọi bởi PayOS khi thanh toán thành công. Module sẽ:
- Cập nhật `payment_status` = 'PAID'
- Cập nhật `transaction_code`
- Gọi `processPaymentCompletion()` để cộng balance/hạt gạo

## Database Schema

```sql
CREATE TABLE payment_records (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    order_code VARCHAR(50) UNIQUE NOT NULL,
    amount BIGINT NOT NULL,
    description VARCHAR(500),
    payment_status VARCHAR(50) DEFAULT 'PENDING',
    transaction_code VARCHAR(100),
    payos_data JSONB DEFAULT '{}',
    checkout_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    paid_at TIMESTAMP,
    payment_type VARCHAR(50) DEFAULT 'NAP_TIEN'
);
```

## Testing

Để test local, dùng PayOS Sandbox:
- URL: https://sb.payos.vn
- Test cards: xem trong PayOS documentation
