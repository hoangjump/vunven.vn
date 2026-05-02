# 📱 Features & Screens - iOS App

## Overview

App iOS native cho Cashback Platform với 13 màn hình chính.

---

## Screen Map

```
┌─────────────────────────────────────────────────────────────────┐
│                        APP NAVIGATION                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐                                                   │
│  │  Splash  │ ──────────────────────────────────────┐           │
│  └──────────┘                                        │           │
│       │                                              │           │
│       ▼                                              │           │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐       │           │
│  │  Login   │───▶│ Register │    │ Forgot   │       │           │
│  │          │◀───│          │    │ Password │       │           │
│  └──────────┘    └──────────┘    └──────────┘       │           │
│       │                                              │           │
│       ▼ (authenticated)                              │           │
│  ┌──────────────────────────────────────────────────┴───────┐   │
│  │                    TAB BAR NAVIGATION                     │   │
│  ├──────────┬──────────┬──────────┬──────────┬──────────────┤   │
│  │   Home   │  Trans-  │  Link    │Notifications│  Profile  │   │
│  │Dashboard │ actions  │Generator │             │           │   │
│  └────┬─────┴────┬─────┴────┬─────┴──────┬──────┴─────┬─────┘   │
│       │          │          │            │            │          │
│       ▼          ▼          ▼            ▼            ▼          │
│  ┌────────┐ ┌────────┐ ┌────────┐  ┌────────┐  ┌────────────┐   │
│  │Referral│ │Trans   │ │Link    │  │Notif   │  │Edit Profile│   │
│  │        │ │Detail  │ │History │  │Detail  │  │Bank Account│   │
│  │Rank    │ │        │ │        │  │        │  │Withdrawal  │   │
│  │        │ │        │ │        │  │        │  │Settings    │   │
│  └────────┘ └────────┘ └────────┘  └────────┘  └────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Priority Levels

| Priority | Meaning | Timeline |
|----------|---------|----------|
| P0 | Must have - MVP | Sprint 1-2 |
| P1 | Should have | Sprint 3-4 |
| P2 | Nice to have | Sprint 5+ |

---

## Screens Detail

### 1. Splash Screen

**Priority:** P0

**Purpose:** Hiển thị logo, check authentication state

**Behavior:**
- Show logo + loading indicator
- Check Keychain for valid token
- If valid → Navigate to Dashboard
- If invalid/expired → Navigate to Login

**Duration:** 1-2 seconds

---

### 2. Login Screen

**Priority:** P0

**Purpose:** Đăng nhập vào app

**UI Components:**
- [ ] Logo app
- [ ] Email text field
- [ ] Password secure field
- [ ] "Quên mật khẩu?" link
- [ ] Login button (primary)
- [ ] Divider "hoặc"
- [ ] Google Sign In button
- [ ] Facebook Sign In button
- [ ] "Chưa có tài khoản? Đăng ký" link

**Validation:**
- Email: required, valid format
- Password: required, min 6 characters

**API:**
- `POST /auth/login`
- `POST /auth/google`
- `POST /auth/facebook`

**Error States:**
- Invalid credentials
- Account not verified
- Network error

---

### 3. Register Screen

**Priority:** P0

**Purpose:** Đăng ký tài khoản mới

**UI Components:**
- [ ] Full name field
- [ ] Email field
- [ ] Phone field (optional)
- [ ] Password field
- [ ] Confirm password field
- [ ] Referral code field (optional, with "Có mã giới thiệu?" toggle)
- [ ] Terms & Privacy checkbox
- [ ] Register button
- [ ] "Đã có tài khoản? Đăng nhập" link

**Validation:**
- Full name: required, 2-100 chars
- Email: required, valid, unique
- Phone: optional, valid VN format
- Password: required, min 6 chars
- Confirm password: must match

**API:** `POST /auth/register`

---

### 4. Forgot Password Screen

**Priority:** P1

**Purpose:** Reset mật khẩu

**UI Components:**
- [ ] Email field
- [ ] Send reset email button
- [ ] Success message
- [ ] Back to login link

**API:** `POST /auth/reset-password`

---

### 5. Dashboard Screen (Home Tab)

**Priority:** P0

**Purpose:** Màn hình chính, tổng quan tài khoản

**UI Components:**

**Header:**
- [ ] Avatar + Greeting ("Xin chào, {name}")
- [ ] Notification bell icon with badge

**Balance Card:**
- [ ] Available balance (large)
- [ ] Pending balance (smaller)
- [ ] "Rút tiền" button

**Quick Actions Grid:**
- [ ] Tạo link Shopee
- [ ] Tạo link TikTok
- [ ] Tạo link Lazada
- [ ] Giới thiệu bạn bè

**Rank Card:**
- [ ] Current rank badge
- [ ] Progress bar to next rank
- [ ] "{X} đơn nữa để lên {next_rank}"

**Recent Transactions:**
- [ ] List 5 recent transactions
- [ ] "Xem tất cả" button

**API:**
- `GET /users/me`
- `GET /users/rank`
- `GET /cashback/transactions?limit=5`

---

### 6. Transactions Screen (Tab)

**Priority:** P0

**Purpose:** Lịch sử giao dịch cashback

**UI Components:**

**Filter Tabs:**
- [ ] Tất cả
- [ ] Đang chờ (pending)
- [ ] Đã duyệt (approved)
- [ ] Đã trả (paid)
- [ ] Bị từ chối (rejected)

**Transaction List:**
- [ ] Merchant logo + name
- [ ] Order amount
- [ ] Cashback amount (color by status)
- [ ] Status badge
- [ ] Date

**Empty State:**
- [ ] Illustration
- [ ] "Chưa có giao dịch nào"
- [ ] "Bắt đầu mua sắm" button

**Pull to Refresh:** ✅

**Infinite Scroll:** ✅ (pagination)

**API:** `GET /cashback/transactions?status={status}&page={page}`

---

### 7. Transaction Detail Screen

**Priority:** P1

**Purpose:** Chi tiết giao dịch

**UI Components:**
- [ ] Merchant logo + name
- [ ] Status badge (large)
- [ ] Order ID
- [ ] Order amount
- [ ] Cashback rate
- [ ] Cashback amount
- [ ] Purchase date
- [ ] Estimated approval date (if pending)
- [ ] Status timeline

**API:** `GET /cashback/transactions/{id}`

---

### 8. Link Generator Screen (Tab)

**Priority:** P0

**Purpose:** Tạo affiliate link

**UI Components:**

**URL Input:**
- [ ] Large text field với placeholder "Dán link sản phẩm vào đây"
- [ ] Paste from clipboard button
- [ ] Clear button

**Platform Detection:**
- [ ] Auto-detect: Shopee, TikTok Shop, Lazada
- [ ] Show platform icon when detected

**Generate Button:**
- [ ] "Tạo link kiếm tiền" button
- [ ] Loading state

**Result Card:**
- [ ] Original URL (truncated)
- [ ] Short URL (prominent)
- [ ] Copy button
- [ ] Share button (native share sheet)

**History Button:**
- [ ] "Xem lịch sử link" → Link History screen

**API:**
- `POST /shopee/generate-link`
- `POST /tiktokshop/generate-link`
- `POST /lazada/generate-link`

---

### 9. Link History Screen

**Priority:** P1

**Purpose:** Xem các link đã tạo

**UI Components:**
- [ ] List of shortened URLs
  - Original URL (truncated)
  - Short URL
  - Click count
  - Created date
  - Copy/Share buttons

**API:** `GET /url-shortener`

---

### 10. Notifications Screen (Tab)

**Priority:** P1

**Purpose:** Danh sách thông báo

**UI Components:**

**Header:**
- [ ] "Thông báo" title
- [ ] "Đánh dấu tất cả đã đọc" button

**Notification List:**
- [ ] Icon by type (cashback, withdrawal, system, promotion)
- [ ] Title
- [ ] Message (2 lines max)
- [ ] Time ago
- [ ] Unread indicator (blue dot)

**Empty State:**
- [ ] "Chưa có thông báo"

**API:**
- `GET /api/notifications`
- `PATCH /api/notifications/{id}/read`
- `PATCH /api/notifications/read-all`

---

### 11. Profile Screen (Tab)

**Priority:** P0

**Purpose:** Quản lý tài khoản

**UI Components:**

**User Card:**
- [ ] Avatar (tappable to change)
- [ ] Full name
- [ ] Email
- [ ] Current rank badge

**Menu Items:**
- [ ] Chỉnh sửa thông tin → Edit Profile
- [ ] Tài khoản ngân hàng → Bank Accounts
- [ ] Rút tiền → Withdrawal
- [ ] Giới thiệu bạn bè → Referral
- [ ] Hạng thành viên → Rank
- [ ] Cài đặt → Settings

**Footer:**
- [ ] App version
- [ ] Logout button (destructive)

---

### 12. Edit Profile Screen

**Priority:** P0

**Purpose:** Chỉnh sửa thông tin cá nhân

**UI Components:**
- [ ] Avatar picker (camera/gallery)
- [ ] Full name field
- [ ] Phone field
- [ ] Email (read-only)
- [ ] Save button

**API:** `PUT /users/me`

---

### 13. Bank Accounts Screen

**Priority:** P1

**Purpose:** Quản lý tài khoản ngân hàng

**UI Components:**

**Account List:**
- [ ] Bank logo + name
- [ ] Account number (masked: ****1234)
- [ ] Account holder name
- [ ] Default badge
- [ ] Edit/Delete actions

**Add Account Button:**
- [ ] "Thêm tài khoản" → Add Bank Account sheet

**Add Bank Account Sheet:**
- [ ] Bank picker (dropdown/search)
- [ ] Account number field
- [ ] Account holder name field
- [ ] Set as default toggle
- [ ] Save button

**API:**
- `GET /bank-accounts`
- `POST /bank-accounts`
- `DELETE /bank-accounts/{id}`

---

### 14. Withdrawal Screen

**Priority:** P0

**Purpose:** Yêu cầu rút tiền

**UI Components:**

**Balance Display:**
- [ ] Available balance (large)
- [ ] Minimum withdrawal note

**Amount Input:**
- [ ] Amount field with VND suffix
- [ ] Quick amount buttons (50K, 100K, 200K, All)

**Method Selection:**
- [ ] Bank transfer
- [ ] MoMo (if available)

**Bank Account Selection:**
- [ ] List saved accounts
- [ ] "Thêm tài khoản mới" option

**Summary:**
- [ ] Amount
- [ ] Fee (if any)
- [ ] Total received

**Submit Button:**
- [ ] "Rút tiền" button

**History Tab:**
- [ ] Withdrawal history list

**API:**
- `GET /withdrawal/methods`
- `POST /withdrawal/request`
- `GET /withdrawal/history`

---

### 15. Referral Screen

**Priority:** P1

**Purpose:** Giới thiệu bạn bè

**UI Components:**

**Referral Card:**
- [ ] Referral code (copyable)
- [ ] QR Code
- [ ] Share button

**Stats:**
- [ ] Total referrals
- [ ] Active referrals
- [ ] Total earnings
- [ ] Pending earnings

**Commission History:**
- [ ] List of referral earnings
- [ ] Referred user (masked email)
- [ ] Amount
- [ ] Status
- [ ] Date

**API:**
- `GET /referral/stats`
- `GET /referral/earnings`

---

### 16. Rank Screen

**Priority:** P2

**Purpose:** Xem hạng thành viên

**UI Components:**

**Current Rank Card:**
- [ ] Rank badge (large, animated)
- [ ] Rank name
- [ ] Benefits list

**Progress:**
- [ ] Progress bar
- [ ] "{X}/{Y} đơn hàng"
- [ ] "Còn {Z} đơn nữa để lên {next_rank}"

**All Ranks:**
- [ ] Vertical list of all ranks
- [ ] Highlight current rank
- [ ] Show benefits for each
- [ ] Lock icon for unreached ranks

**API:**
- `GET /users/rank`
- `GET /users/ranks`

---

### 17. Settings Screen

**Priority:** P1

**Purpose:** Cài đặt app

**UI Components:**

**Notification Settings:**
- [ ] Push notifications toggle
- [ ] Email notifications toggle

**Security:**
- [ ] Change password
- [ ] Face ID / Touch ID toggle

**About:**
- [ ] Terms of Service
- [ ] Privacy Policy
- [ ] App version
- [ ] Contact support

**Danger Zone:**
- [ ] Delete account (confirmation required)

---

## User Flows

### Flow 1: First Time User

```
1. Open app → Splash
2. No token → Login screen
3. Tap "Đăng ký" → Register
4. Fill form → Submit
5. Success → Dashboard
6. See onboarding tooltips (optional)
```

### Flow 2: Generate Affiliate Link

```
1. Dashboard → Tap "Tạo link Shopee"
2. OR Tab → Link Generator
3. Paste product URL
4. Auto-detect platform (Shopee)
5. Tap "Tạo link"
6. Loading...
7. Show result with short URL
8. Tap "Copy" or "Chia sẻ"
9. Share via Messages, Zalo, Facebook...
```

### Flow 3: Check Cashback Status

```
1. User receives push: "Đơn hàng mới được ghi nhận"
2. Tap notification → Transaction Detail
3. OR Dashboard → "Xem tất cả" → Transactions
4. Filter by "Đang chờ"
5. See estimated approval date
```

### Flow 4: Withdraw Earnings

```
1. Dashboard → Tap "Rút tiền"
2. OR Profile → Rút tiền
3. Enter amount (min 50,000đ)
4. Select bank account (or add new)
5. Review summary
6. Tap "Rút tiền"
7. Confirm with Face ID (optional)
8. Success → Show withdrawal ID
9. Track in Withdrawal History
```

### Flow 5: Refer a Friend

```
1. Profile → Giới thiệu bạn bè
2. Copy referral code/link
3. Share via native share sheet
4. Friend registers with code
5. User sees new referral in stats
6. When friend earns cashback → User gets commission
```

---

## Accessibility Requirements

- [ ] VoiceOver support cho tất cả screens
- [ ] Dynamic Type support
- [ ] Minimum touch target: 44x44pt
- [ ] Color contrast ratio ≥ 4.5:1
- [ ] Haptic feedback cho important actions

---

## Localization

**Primary:** Vietnamese (vi-VN)

**Future:** English (en-US)

**Số tiền format:**
- VN: `1.000.000 ₫` hoặc `1,000,000 VND`

**Ngày format:**
- VN: `20/01/2024` hoặc `20 tháng 1, 2024`

---

## Analytics Events

Track các events sau:

| Event | Parameters |
|-------|------------|
| `app_open` | - |
| `login_success` | method: email/google/facebook |
| `register_success` | has_referral: bool |
| `link_generated` | platform: shopee/tiktok/lazada |
| `link_shared` | medium: copy/share |
| `withdrawal_requested` | amount, method |
| `notification_opened` | type |

---

## Push Notifications

| Type | Title | Body |
|------|-------|------|
| cashback_pending | Đơn hàng mới | Đơn hàng {order_id} đã được ghi nhận. Cashback: {amount} |
| cashback_approved | Cashback đã duyệt | +{amount} đã được cộng vào tài khoản! |
| withdrawal_completed | Rút tiền thành công | {amount} đã được chuyển vào tài khoản của bạn |
| referral_bonus | Thưởng giới thiệu | Bạn nhận được {amount} từ người được giới thiệu! |
