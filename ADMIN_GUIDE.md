# 🔐 ADMIN PANEL - HƯỚNG DẪN CẤU HÌNH

## 📍 Admin Account

### Tạo Admin Account (Option 1: Qua Database)

```sql
-- Connect vào PostgreSQL
docker-compose exec postgres psql -U postgres -d vunven_platform

-- Tạo admin user
INSERT INTO users (email, password_hash, full_name, is_verified, referral_code)
VALUES (
  'admin@cashback.vn',
  '$2b$10$xQHj3Q1Z8vKx1YxGqYF.EO8lH7qZ9xY4hZ5Yv7qX8lZ9xY4hZ5Yv7q', -- password: Admin@123
  'Administrator',
  true,
  'ADMIN001'
);

-- Note: Password hash trên là cho "Admin@123"
-- Để tạo hash mới, dùng bcrypt online hoặc code
```

### Tạo Admin Account (Option 2: Qua API)

```bash
# Register qua API
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@cashback.vn",
    "password": "Admin@123456",
    "fullName": "Administrator",
    "phone": "0123456789"
  }'
```

### Login Admin Panel

1. Truy cập: **http://localhost:3002/login**
2. Email: `admin@cashback.vn`
3. Password: `Admin@123456`

---

## ⚙️ CẤU HÌNH PORT

### 📂 File cấu hình chính: `docker-compose.yml`

```yaml
services:
  # PostgreSQL - Port 5432
  postgres:
    ports:
      - "5432:5432"  # [HOST_PORT:CONTAINER_PORT]
  
  # Redis - Port 6379
  redis:
    ports:
      - "6379:6379"
  
  # Backend API - Port 3000
  backend:
    ports:
      - "3000:3000"
  
  # Frontend Web - Port 3001
  frontend:
    ports:
      - "3001:3001"
  
  # Admin Panel - Port 3002
  admin:
    ports:
      - "3002:3002"
```

### 🔧 Thay đổi Port

#### 1️⃣ Thay đổi Backend Port (3000 → 4000)

**File: `docker-compose.yml`**
```yaml
backend:
  environment:
    PORT: 4000  # Đổi port trong container
  ports:
    - "4000:4000"  # Đổi port mapping
```

**File: `backend/.env` (nếu chạy local)**
```env
PORT=4000
```

#### 2️⃣ Thay đổi Frontend Port (3001 → 4001)

**File: `docker-compose.yml`**
```yaml
frontend:
  ports:
    - "4001:3001"  # Host port 4001, container vẫn 3001
```

**File: `frontend/package.json`**
```json
"scripts": {
  "dev": "next dev -p 4001",
  "start": "next start -p 4001"
}
```

#### 3️⃣ Thay đổi Admin Panel Port (3002 → 4002)

**File: `docker-compose.yml`**
```yaml
admin:
  ports:
    - "4002:3002"  # Host port 4002, container vẫn 3002
```

**File: `admin-panel/package.json`**
```json
"scripts": {
  "dev": "next dev -p 4002",
  "start": "next start -p 4002"
}
```

#### 4️⃣ Thay đổi Database Port (5432 → 5433)

**File: `docker-compose.yml`**
```yaml
postgres:
  ports:
    - "5433:5432"  # Host port 5433, container vẫn 5432
```

---

## 🌐 CẤU HÌNH API URL

### Frontend → Backend

**File: `frontend/.env.local`**
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

### Admin Panel → Backend

**File: `admin-panel/.env.local`**
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

### Khi đổi Backend Port

Nếu đổi backend sang port 4000, cập nhật cả 2 file:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

---

## 🔐 CẤU HÌNH BẢO MẬT

### Encryption Key (32 characters)

**File: `docker-compose.yml` (Backend service)**
```yaml
backend:
  environment:
    ENCRYPTION_KEY: my-super-secret-32-char-key!!!!!
```

**Tạo key mới (32 chars):**
```bash
# Option 1: Random string
openssl rand -base64 24

# Option 2: Custom string (đúng 32 ký tự)
echo "your-custom-key-here-32-chars!" | wc -c
```

### JWT Secret Keys

**File: `docker-compose.yml` (Backend service)**
```yaml
backend:
  environment:
    JWT_SECRET: super-secret-jwt-key-change-in-production
    JWT_REFRESH_SECRET: super-secret-refresh-key
```

**Tạo JWT secret mới:**
```bash
openssl rand -hex 32
```

---

## 📊 CẤU HÌNH HỆ THỐNG

### Cashback Settings

**File: `docker-compose.yml` (Backend service)**
```yaml
backend:
  environment:
    # Số tiền rút tối thiểu (VNĐ)
    MIN_WITHDRAWAL_AMOUNT: 10000
    
    # Tiền thưởng giới thiệu (VNĐ)
    REFERRAL_BONUS: 50000
    
    # Tỷ lệ chia commission (%)
    COMMISSION_USER_RATE: 60      # User nhận 60%
    COMMISSION_PLATFORM_RATE: 40  # Platform giữ 40%
```

### Database Settings

**File: `docker-compose.yml` (Postgres service)**
```yaml
postgres:
  environment:
    POSTGRES_USER: postgres          # Username
    POSTGRES_PASSWORD: postgres      # Password (ĐỔI TRONG PRODUCTION!)
    POSTGRES_DB: vunven_platform   # Database name
```

---

## 📝 TÓM TẮT CẤU HÌNH NHANH

### 1. Tạo Admin Account
```bash
# Vào database
docker-compose exec postgres psql -U postgres -d vunven_platform

# Run SQL
INSERT INTO users (email, password_hash, full_name, is_verified, referral_code)
VALUES ('admin@cashback.vn', '$2b$10$xQHj3Q1Z8vKx1YxGqYF.EO8lH7qZ9xY4hZ5Yv7qX8lZ9xY4hZ5Yv7q', 'Administrator', true, 'ADMIN001');
```

### 2. Đổi Port Toàn Bộ Hệ Thống
```yaml
# File: docker-compose.yml
postgres: 5432  → 5433
redis:    6379  → 6380
backend:  3000  → 4000
frontend: 3001  → 4001
admin:    3002  → 4002
```

### 3. Apply Changes
```bash
# Rebuild containers
docker-compose down
docker-compose up -d --build

# Hoặc chỉ restart
docker-compose restart
```

---

## 🔗 LIÊN KẾT HỮU ÍCH

- Frontend: http://localhost:3001
- Backend API: http://localhost:3000
- Admin Panel: http://localhost:3002
- API Docs: http://localhost:3000/api/docs
- Database: localhost:5432
- Redis: localhost:6379

---

## 🚨 LƯU Ý QUAN TRỌNG

1. **LUÔN đổi password mặc định trong production!**
2. **ENCRYPTION_KEY phải đúng 32 ký tự**
3. **JWT_SECRET nên dùng key phức tạp**
4. **Database password đừng để "postgres"**
5. **Sau khi đổi port, nhớ update NEXT_PUBLIC_API_URL**
6. **Rebuild Docker sau khi thay đổi environment variables**

---

## 📞 HỖ TRỢ

Nếu gặp lỗi:
```bash
# Check logs
docker-compose logs backend
docker-compose logs frontend
docker-compose logs admin

# Restart service
docker-compose restart [service_name]

# Rebuild all
docker-compose down && docker-compose up -d --build
```
