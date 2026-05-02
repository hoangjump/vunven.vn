# Chatbot Integration

Hệ thống tích hợp chatbot cho Facebook Messenger và Telegram.

## Modules

### 1. Facebook Auth (`/modules/facebook-auth`)
Xử lý OAuth 2.0 với Facebook để liên kết tài khoản.

### 2. Chatbot (`/modules/chatbot`)
Module dùng chung cho Messenger và Telegram:
- Session management
- User balance queries
- Merchant listings
- Menu/Help generators

### 3. Messenger Bot (`/modules/messenger-bot`)
Facebook Messenger webhook và bot logic.

### 4. Telegram Bot (`/modules/telegram-bot`)
Telegram webhook và hệ thống link code.

## Setup

### Bước 1: Chạy Migration
```bash
docker exec -i cashback_postgres psql -U postgres -d vunven_platform < database/migrations/014_chatbot_system.sql
```

### Bước 2: Cấu hình Environment Variables

Thêm vào `.env` hoặc `docker-compose.yml`:

```env
# Facebook Messenger Bot
FACEBOOK_APP_ID=your-facebook-app-id
FACEBOOK_APP_SECRET=your-facebook-app-secret
FACEBOOK_PAGE_ACCESS_TOKEN=your-page-access-token
MESSENGER_VERIFY_TOKEN=hoantien_messenger_verify_2024

# Telegram Bot
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_BOT_USERNAME=VunVenBot
TELEGRAM_LINK_CODE_EXPIRY_MINUTES=15
```

### Bước 3: Setup Facebook Messenger

1. Vào [Facebook Developers](https://developers.facebook.com/apps)
2. Tạo app mới hoặc chọn app hiện tại
3. Thêm product "Messenger"
4. Generate Page Access Token
5. Set webhook URL: `https://your-domain.com/api/messenger-bot/webhook`
6. Verify token: `hoantien_messenger_verify_2024`
7. Subscribe events: `messages`, `messaging_postbacks`

### Bước 4: Setup Telegram Bot

1. Mở Telegram, tìm @BotFather
2. Gửi `/newbot` và làm theo hướng dẫn
3. Copy bot token
4. Set webhook:
```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://your-domain.com/api/telegram-bot/webhook"
```

### Bước 5: Rebuild & Deploy
```bash
docker-compose build backend
docker-compose up -d backend
```

## API Endpoints

### Facebook Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /facebook-auth/login | No | Get OAuth URL |
| GET | /facebook-auth/callback | No | OAuth callback |
| POST | /facebook-auth/link | Yes | Link FB account |
| DELETE | /facebook-auth/unlink | Yes | Unlink FB account |

### Messenger Bot
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /messenger-bot/webhook | No | Verify webhook |
| POST | /messenger-bot/webhook | No | Receive events |

### Telegram Bot
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /telegram-bot/webhook | No | Receive updates |
| POST | /telegram-bot/verify-code | Yes | Verify link code |
| GET | /telegram-bot/webhook-info | Yes | Get webhook info |
| POST | /telegram-bot/set-webhook | Yes | Set webhook URL |

## Database Tables

```sql
-- Facebook OAuth data
facebook_auth (id, user_id, facebook_id, access_token, ...)

-- Chatbot sessions (Messenger & Telegram)
chatbot_sessions (id, platform, platform_user_id, user_id, ...)

-- Telegram link codes for account linking
telegram_link_codes (id, telegram_user_id, code, is_used, expires_at)
```

## Bot Commands

### Messenger
- Quick Replies: Đăng nhập, Mua sắm, Tích điểm, Hướng dẫn, Hỗ trợ
- Generic Templates: Merchant list với buttons

### Telegram
- `/start` - Welcome message
- `/menu` - Show main menu
- `/login` - Get link code
- `/shop` - Show merchants
- `/balance` - Check balance
- `/help` - How to use
- `/support` - Contact support
- `/logout` - Logout

## Flow Diagrams

### Messenger Login Flow
```
User sends message → Bot checks session
  → Not logged in → Send FB Login button
  → User clicks → OAuth flow → Session created
  → Logged in → Show full menu
```

### Telegram Login Flow
```
User sends /login → Bot generates 8-char code
  → User goes to website → Login → Enter code
  → Backend validates → Session created
  → Bot notifies user
```
