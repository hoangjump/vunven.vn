# CHANGELOG

## 2026-05-02 — Documentation sync

- Chuẩn hóa docs public sang wording “hạt gạo”, giữ `coins`/`coinBalance` như tên API/backend legacy.
- Cập nhật database docs theo `vunven_platform` và Docker stack có `payments` port `3005`.
- Thay reference bắt buộc tới `.ai/*` không tồn tại bằng tài liệu hiện có trong `docs/` và các spec/guide hiện hành.
- Sửa path backup, branding iOS, và TODO cũ của Chrome extension.


## [1.2.0] - 2026-02-01

### Added - Chatbot Integration
- **Facebook OAuth Module** (`facebook-auth`)
  - OAuth 2.0 login flow with Facebook
  - Link/unlink Facebook accounts
  - Store access tokens securely
  
- **Chatbot Shared Module** (`chatbot`)
  - Shared session management for Messenger & Telegram
  - User balance queries
  - Merchant listings
  - Help & menu generators

- **Facebook Messenger Bot** (`messenger-bot`)
  - Webhook verification
  - Quick replies & generic templates
  - Message handling (text, postback)
  - Account linking via Facebook OAuth

- **Telegram Bot** (`telegram-bot`)
  - Webhook for updates
  - Inline keyboards
  - Link code system for account linking
  - Command handlers (/start, /menu, /balance, etc.)

### Database
- Migration 014_chatbot_system.sql
  - `facebook_auth` table
  - `chatbot_sessions` table
  - `telegram_link_codes` table

### Configuration
- Updated docker-compose.yml with chatbot env vars
- Updated .env.example with Facebook & Telegram configs
- Added setup-chatbot.sh script

### Documentation
- Updated api-map.md with new endpoints
- Updated database-schema.md with new tables
- Updated feature-dependencies.json

---

## [1.1.0] - 2026-01-30

### Added
- User Rank System (Bronze, Silver, Gold, Platinum, Diamond)
- Referral Commission changed from fixed 50K to 5% with 1 year limit
- Download App page
- Chrome Extension page
- URL Shortener module

---

## [1.0.0] - 2026-01-27

### Added
- Initial project setup with AI context
- Modular architecture
- Docker setup
- Documentation structure

### AI Context Files
- AGENTS.md - Main agent instructions
- README.md - Project overview
- docs/ - System design and operations guides
- database/migrations/ - Database migration source of truth
- REPORT.md and vunven-app/API-SPEC.md - API overview/specs
- CLAUDE.md and .github/copilot-instructions.md - Coding standards
- backend/src/modules/ - Module relationships in source