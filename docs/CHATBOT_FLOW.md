# Chatbot System Flow Documentation

## 📋 Tổng quan hệ thống

Hệ thống chatbot tích hợp Facebook Messenger và Telegram cho nền tảng cashback.

---

## 🗂️ Modules đã tạo

### 1. Facebook Auth (`/modules/facebook-auth`)
- **Controller**: `/api/v1/facebook-auth`
- **Chức năng**: OAuth 2.0 với Facebook
- **Endpoints**:
  - `GET /login` - Redirect đến Facebook login
  - `GET /callback` - Xử lý callback từ Facebook
  - `POST /link` - Liên kết tài khoản Facebook (cần auth)
  - `POST /unlink` - Hủy liên kết (cần auth)

### 2. Chatbot (`/modules/chatbot`)
- **Shared module** cho Messenger và Telegram
- **Chức năng**:
  - Session management (`chatbot_sessions`)
  - Query user balance
  - Query top merchants
  - Generate menu/help text

### 3. Messenger Bot (`/modules/messenger-bot`)
- **Controller**: `/api/v1/messenger-bot`
- **Chức năng**: Facebook Messenger webhook
- **Endpoints**:
  - `GET /webhook` - Verify webhook (Facebook)
  - `POST /webhook` - Receive events
  - `POST /send` - Test send message

### 4. Telegram Bot (`/modules/telegram-bot`)
- **Controller**: `/api/v1/telegram-bot`
- **Chức năng**: Telegram webhook và link code
- **Endpoints**:
  - `POST /webhook` - Receive updates
  - `POST /verify-code` - Verify link code (cần auth)
  - `GET /webhook-info` - Get webhook info
  - `POST /set-webhook` - Set webhook URL
  - `POST /delete-webhook` - Delete webhook

---

## 🔄 Login Flows

### Flow 1: Messenger Login (Facebook OAuth)

```
┌─────────────────────────────────────────────────────────────────┐
│                    MESSENGER LOGIN FLOW                          │
└─────────────────────────────────────────────────────────────────┘

User nhắn trong Messenger
        │
        ▼
┌───────────────────┐
│ Bot check session │
│ (chatbot_sessions)│
└─────────┬─────────┘
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
[Chưa login] [Đã login]
    │           │
    ▼           ▼
Bot gửi      Hiển thị
Login Button  Menu đầy đủ
    │
    ▼
User tap Login
    │
    ▼
Facebook OAuth popup
    │
    ▼
User authorize
    │
    ▼
┌─────────────────────────┐
│ Facebook callback       │
│ → Backend lấy profile   │
│ → Check email in users  │
└───────────┬─────────────┘
            │
    ┌───────┴───────┐
    │               │
    ▼               ▼
[Email exists]  [Email new]
    │               │
    ▼               ▼
Link FB auth    Create user
+ Create        + Link FB auth
session         + Create session
    │               │
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │ Bot thông báo │
    │ Login thành   │
    │ công ✅       │
    └───────────────┘
```

### Flow 2: Telegram Login (Link Code)

```
┌─────────────────────────────────────────────────────────────────┐
│                    TELEGRAM LOGIN FLOW                           │
└─────────────────────────────────────────────────────────────────┘

User gửi /login trong Telegram
        │
        ▼
┌───────────────────────┐
│ Bot generate code     │
│ (8 ký tự, expire 15') │
│ Lưu telegram_link_codes│
└───────────┬───────────┘
            │
            ▼
    ┌───────────────────────────┐
    │ Bot gửi:                  │
    │ "Mã của bạn: [ABC12345]   │
    │ Vào web → Cài đặt →       │
    │ Liên kết Telegram"        │
    └───────────┬───────────────┘
                │
                ▼
        ┌───────────────┐
        │ User vào web  │
        │ (đã login)    │
        └───────┬───────┘
                │
                ▼
        ┌───────────────────┐
        │ Nhập code vào     │
        │ Settings page     │
        └───────┬───────────┘
                │
                ▼
        POST /telegram-bot/verify-code
                │
                ▼
    ┌───────────────────────────┐
    │ Backend validate:         │
    │ - Code exists?            │
    │ - is_used = false?        │
    │ - expires_at > NOW()?     │
    └───────────┬───────────────┘
                │
        ┌───────┴───────┐
        │               │
        ▼               ▼
    [Valid]         [Invalid]
        │               │
        ▼               ▼
    Mark used       Error message
    Create session
        │
        ▼
    ┌───────────────┐
    │ Bot thông báo │
    │ Liên kết      │
    │ thành công ✅ │
    └───────────────┘
```

---

## 🎛️ Chatbot Menu

| Command | Chưa login | Đã login |
|---------|------------|----------|
| /start | Welcome + Login prompt | Welcome + Full menu |
| /login | Generate login method | "Đã đăng nhập rồi" |
| /shop | Yêu cầu đăng nhập | Hiển thị merchants |
| /balance | Yêu cầu đăng nhập | Hiển thị số dư |
| /help | Hướng dẫn chung | Hướng dẫn chung |
| /support | Thông tin hỗ trợ | Thông tin hỗ trợ |
| /logout | - | Đăng xuất |

---

## 🗄️ Database Tables

### `facebook_auth`
```sql
- id (PK)
- user_id (FK → users)
- facebook_id (UNIQUE)
- facebook_email
- facebook_name
- facebook_avatar_url
- created_at, updated_at
```

### `chatbot_sessions`
```sql
- id (PK)
- platform ('messenger' | 'telegram')
- platform_user_id (Messenger PSID / Telegram user_id)
- user_id (FK → users)
- session_data (JSONB)
- is_active
- created_at, updated_at
- UNIQUE(platform, platform_user_id)
```

### `telegram_link_codes`
```sql
- id (PK)
- telegram_user_id
- code (8 chars, UNIQUE)
- is_used (default false)
- expires_at (NOW() + 15 minutes)
- created_at
```

---

## ⚙️ Environment Variables

```env
# Facebook OAuth & Messenger
FACEBOOK_APP_ID=
FACEBOOK_APP_SECRET=
FACEBOOK_PAGE_ACCESS_TOKEN=
MESSENGER_VERIFY_TOKEN=hoantien_messenger_verify_2024
FACEBOOK_REDIRECT_URI=https://api.hoantien.vn/api/v1/facebook-auth/callback

# Telegram Bot
TELEGRAM_BOT_TOKEN=
TELEGRAM_BOT_USERNAME=VunVenBot
TELEGRAM_LINK_CODE_EXPIRY_MINUTES=15
TELEGRAM_LINK_CODE_LENGTH=8

# Frontend URL (for redirects)
FRONTEND_URL=https://hoantien.vn
```

---

## 🚀 Setup Instructions

### 1. Database Migration
```bash
docker exec -i cashback_postgres psql -U postgres -d vunven_platform < database/migrations/014_chatbot_system.sql
```

### 2. Configure Facebook App
1. Go to [Facebook Developers](https://developers.facebook.com/apps)
2. Create/select app
3. Add Messenger product
4. Generate Page Access Token
5. Set webhook: `https://your-domain.com/api/v1/messenger-bot/webhook`
6. Verify token: `hoantien_messenger_verify_2024`
7. Subscribe to: `messages`, `messaging_postbacks`

### 3. Configure Telegram Bot
1. Message @BotFather on Telegram
2. Send `/newbot` and follow instructions
3. Copy bot token
4. Set webhook:
```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://your-domain.com/api/v1/telegram-bot/webhook"
```

### 4. Rebuild & Deploy
```bash
docker-compose build backend
docker-compose up -d backend
```

---

## 📝 API Reference

### Facebook Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /facebook-auth/login | ❌ | Redirect to FB OAuth |
| GET | /facebook-auth/callback | ❌ | OAuth callback |
| POST | /facebook-auth/link | ✅ | Link FB to user |
| POST | /facebook-auth/unlink | ✅ | Unlink FB |

### Messenger Bot
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /messenger-bot/webhook | ❌ | Verify webhook |
| POST | /messenger-bot/webhook | ❌ | Receive events |
| POST | /messenger-bot/send | ✅ | Test send |

### Telegram Bot
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /telegram-bot/webhook | ❌ | Receive updates |
| POST | /telegram-bot/verify-code | ✅ | Verify link code |
| GET | /telegram-bot/webhook-info | ✅ | Get info |
| POST | /telegram-bot/set-webhook | ✅ | Set webhook |
| POST | /telegram-bot/delete-webhook | ✅ | Delete webhook |
