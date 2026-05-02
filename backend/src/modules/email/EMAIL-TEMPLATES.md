# Email Templates — Biến & Trigger

## Cấu hình SMTP (.env)

```env
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=a53878001@smtp-brevo.com
SMTP_PASS=xkeysib-xxx
EMAIL_FROM_NAME=Vun Vén
EMAIL_FROM_EMAIL=noreply@vunven.vn
EMAIL_REPLY_TO=support@vunven.vn
```

Đổi provider: chỉ sửa 4 biến SMTP_*, không sửa code.

---

## Templates

### 1. welcome.hbs — Chào mừng user mới

**Trigger:** User đăng ký tài khoản
**Subject:** `Chào mừng bạn đến với Vun Vén! 🎉`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |

---

### 2. cashback-confirmed.hbs — Hạt gạo thưởng xác nhận

**Trigger:** Đơn hàng được xác nhận hạt gạo
**Subject:** `Hạt gạo thưởng {amount} đã được xác nhận! 💰`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{amount}}` | string | 50.000đ |
| `{{merchant}}` | string | Shopee |
| `{{orderDate}}` | string | 27/03/2026 |

---

### 3. withdrawal-status.hbs — Cập nhật đổi thưởng

**Trigger:** Trạng thái đổi thưởng thay đổi
**Subject:** `Cập nhật đổi thưởng: {statusLabel}`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{amount}}` | string | 100.000đ |
| `{{status}}` | string | completed |
| `{{statusLabel}}` | string | Thành công (tự gen) |
| `{{bankName}}` | string? | Vietcombank |

---

### 4. order-sync.hbs — Đơn hàng đồng bộ

**Trigger:** Đồng bộ đơn hàng mới từ Shopee/Lazada
**Subject:** `{ordersCount} đơn hàng mới được đồng bộ`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{ordersCount}}` | number | 3 |
| `{{totalCommission}}` | string | 25.000đ |

---

### 5. partner-welcome.hbs — Chào mừng đối tác

**Trigger:** Auto-create partner profile (lần đầu dùng extension)
**Subject:** `Chào mừng đối tác VunVen Partner! 🤝`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{tier}}` | string | Free |
| `{{nickname}}` | string | vanhoang2k4 |

---

### 6. license-activated.hbs — Kích hoạt license key

**Trigger:** User kích hoạt license key thành công
**Subject:** `Gói {tier} đã được kích hoạt! 🔓`
**Auto-send:** Có (partner-license.service.ts → activate)

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{tier}}` | string | Pro |
| `{{licenseKey}}` | string | TVP-AB3D-EF7K-GH2N |
| `{{billingCycle}}` | string | Hàng tháng |
| `{{expiresAt}}` | string | 27/04/2026 |

---

### 7. tier-upgraded.hbs — Nâng cấp tier

**Trigger:** User nâng cấp từ tier thấp lên cao
**Subject:** `Nâng cấp lên {newTier} thành công! 🚀`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{oldTier}}` | string | Free |
| `{{newTier}}` | string | Pro |
| `{{expiresAt}}` | string | 27/04/2026 |

---

### 8. subscription-expiring.hbs — Sắp hết hạn

**Trigger:** Cron job hàng ngày, gửi khi còn 7 ngày
**Subject:** `Gói {tier} sắp hết hạn ({daysLeft} ngày)`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{tier}}` | string | Pro |
| `{{daysLeft}}` | number | 7 |
| `{{expiresAt}}` | string | 27/04/2026 |

---

### 9. subscription-expired.hbs — Đã hết hạn

**Trigger:** Auto-downgrade khi verify phát hiện hết hạn
**Subject:** `Gói {tier} đã hết hạn`
**Auto-send:** Có (partner-license.service.ts → verify auto-downgrade)

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{tier}}` | string | Pro |

---

### 10. license-revoked.hbs — Key bị thu hồi

**Trigger:** Admin thu hồi license key
**Subject:** `Thông báo về tài khoản đối tác`
**Auto-send:** Có (partner-license.service.ts → revokeKey)

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{reason}}` | string? | Vi phạm điều khoản |

---

### 11. partner-weekly.hbs — Báo cáo tuần

**Trigger:** Cron job hàng tuần (thứ 2, 9h sáng)
**Subject:** `Báo cáo tuần VunVen Partner 📊`

| Biến | Kiểu | Ví dụ |
|------|------|-------|
| `{{name}}` | string | Văn Hoàng |
| `{{tier}}` | string | Pro |
| `{{searchesThisWeek}}` | number | 42 |
| `{{pageViews}}` | number | 156 |
| `{{apiRequests}}` | number | 89 |
| `{{daysLeft}}` | number? | 23 |

---

## Layout chung (base.hbs)

Tất cả template con được wrap trong `base.hbs`:
- Header: gradient cam + logo VunVen
- Body: `{{{body}}}` — nội dung template con
- Footer: link vunven.vn + quản lý thông báo + copyright

Biến tự động: `{{subject}}`, `{{year}}`

---

## Auto-send hooks

| Event | Template | Hook location |
|-------|----------|---------------|
| Kích hoạt key | license-activated | partner-license.service.ts → activate() |
| Hết hạn (auto-downgrade) | subscription-expired | partner-license.service.ts → verify() |
| Admin thu hồi key | license-revoked | partner-license.service.ts → revokeKey() |

---

## Gọi thủ công

```typescript
// Inject EmailService (global module)
constructor(private readonly emailService: EmailService) {}

// Gửi email
await this.emailService.sendWelcome('user@email.com', 'Hoàng');
await this.emailService.sendCashbackConfirmed('user@email.com', { name, amount, merchant, orderDate });
await this.emailService.sendPartnerWelcome('user@email.com', { name, tier, nickname });
await this.emailService.sendCustom('user@email.com', 'Subject', '<h1>HTML content</h1>');
```
