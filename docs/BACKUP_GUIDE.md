# ===========================================
# Hướng dẫn Backup & Chuyển máy
# ===========================================

## 🔄 Backup thủ công an toàn (khuyên dùng)

Dùng `pg_dump` để xuất snapshot nhất quán từ Postgres trong Docker:

```bash
cd /Users/hoangjump/Downloads/vunven.vn
./scripts/backup.sh
```

File sẽ nằm trong `backups/backup_YYYYMMDD_HHMMSS.sql.gz`.

## 📦 Backup raw Docker volume để cắp đi nhanh

Cách này đóng gói nguyên volume Postgres thành `.tar.gz`. Script sẽ tạm dừng service `postgres`, tar volume, rồi bật lại để tránh copy lúc DB đang ghi.

```bash
cd /Users/hoangjump/Downloads/vunven.vn
./scripts/backup-volume.sh
```

File sẽ nằm trong `backups/volumes/postgres_volume_YYYYMMDD_HHMMSS.tar.gz`, kèm symlink `backups/volumes/latest-postgres-volume.tar.gz`.

Restore raw volume:

```bash
./scripts/restore-volume.sh backups/volumes/latest-postgres-volume.tar.gz
```

> Khi chuyển máy, nên cắp cả `backups/` để có cả SQL backup và volume backup.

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
# 1. Backup SQL mới nhất
./scripts/backup.sh

# 2. Backup raw Docker volume để cắp đi nhanh
./scripts/backup-volume.sh

# 3. Copy cả project (bao gồm folder backups)
# Dùng USB, AirDrop, hoặc Git
```

### Trên máy MỚI:
```bash
# 1. Copy project vào máy mới

# 2. Start containers
docker compose up -d postgres

# 3. Restore bằng SQL backup an toàn
./scripts/restore.sh backups/backup_YYYYMMDD_HHMMSS.sql.gz

# Hoặc restore raw Docker volume nếu muốn bê nguyên trạng volume
./scripts/restore-volume.sh backups/volumes/latest-postgres-volume.tar.gz

# 4. Start toàn bộ stack
docker compose up -d
```

## 📁 Cấu trúc backups
```
backups/
├── backup_20260128_143000.sql.gz              # SQL dump an toàn
├── backup_20260127_020000.sql.gz
├── volumes/
│   ├── postgres_volume_20260128_143000.tar.gz # Raw Docker volume
│   └── latest-postgres-volume.tar.gz          # Symlink bản mới nhất
└── ...
```

## 💡 Tips

1. **Sync backups lên cloud:**
   - Đưa folder `backups/` vào iCloud Drive, Google Drive, Dropbox
   - Hoặc push lên private Git repo

2. **Backup trước khi:**
   - `docker compose down -v` (xóa volumes)
   - Update database schema
   - Deploy production
   - Copy project sang máy khác

3. **Kiểm tra SQL backup:**
   ```bash
   # Xem nội dung backup
   gunzip -c backups/backup_xxx.sql.gz | head -100
   ```

4. **Kiểm tra raw volume backup:**
   ```bash
   tar tzf backups/volumes/postgres_volume_xxx.tar.gz | head
   ```

5. **Ưu tiên khi chuyển máy:**
   - Luôn có ít nhất 1 file SQL backup từ `./scripts/backup.sh`.
   - Volume backup dùng để cắp nhanh nguyên trạng local Docker.
   - Không copy trực tiếp Docker volume khi Postgres đang chạy.
