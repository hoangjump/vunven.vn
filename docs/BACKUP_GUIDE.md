# ===========================================
# Hướng dẫn Backup & Chuyển máy
# ===========================================

## 🔄 Backup thủ công

```bash
cd /Users/hoangjump/Downloads/vunven.vn
./scripts/backup.sh
```

## ⏰ Setup Auto Backup (mỗi ngày lúc 2:00 AM)

### Cách 1: Dùng crontab
```bash
# Mở crontab editor
crontab -e

# Thêm dòng này (backup lúc 2:00 AM mỗi ngày):
0 2 * * * /Users/hoangjump/Downloads/vunven.vn/scripts/backup.sh >> /Users/hoangjump/Downloads/vunven.vn/backups/backup.log 2>&1
```

### Cách 2: Dùng launchd (macOS native, tốt hơn)
```bash
# Script đã tạo sẵn:
./scripts/setup-auto-backup.sh
```

## 🖥️ Chuyển sang máy mới

### Trên máy CŨ:
```bash
# 1. Backup mới nhất
./scripts/backup.sh

# 2. Copy cả project (bao gồm folder backups)
# Dùng USB, AirDrop, hoặc Git
```

### Trên máy MỚI:
```bash
# 1. Copy project vào máy mới

# 2. Start containers
docker-compose up -d

# 3. Đợi containers healthy (khoảng 30s)
docker-compose ps

# 4. Restore database
./scripts/restore.sh backups/backup_YYYYMMDD_HHMMSS.sql.gz
```

## 📁 Cấu trúc backups
```
backups/
├── backup_20260128_143000.sql.gz  # 9.9KB
├── backup_20260127_020000.sql.gz
├── backup_20260126_020000.sql.gz
└── ... (giữ tối đa 30 bản)
```

## 💡 Tips

1. **Sync backups lên cloud:**
   - Đưa folder `backups/` vào iCloud Drive, Google Drive, Dropbox
   - Hoặc push lên private Git repo

2. **Backup trước khi:**
   - `docker-compose down -v` (xóa volumes)
   - Update database schema
   - Deploy production

3. **Kiểm tra backup:**
   ```bash
   # Xem nội dung backup
   gunzip -c backups/backup_xxx.sql.gz | head -100
   ```
