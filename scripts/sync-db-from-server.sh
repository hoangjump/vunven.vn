#!/bin/bash
# ============================================
# Sync Database from Production Server to Local Dev
# ============================================
# Usage: ./scripts/sync-db-from-server.sh
#
# Cách dùng:
# 1. Trên SERVER Windows: chạy dump trước
#    docker exec cashback_postgres pg_dump -U postgres -d cashback_platform --no-owner --no-acl > backup_dev.sql
#
# 2. Copy file backup_dev.sql về Mac (qua SCP, Google Drive, USB, etc.)
#    Đặt vào thư mục backups/
#
# 3. Chạy script này trên Mac:
#    ./scripts/sync-db-from-server.sh
# ============================================

set -e

BACKUP_FILE="${1:-backups/backup_dev.sql}"
CONTAINER="cashback_postgres"
DB_NAME="cashback_platform"
DB_USER="postgres"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}🔄 Sync Database from Server to Local${NC}"
echo "============================================"

# Check if backup file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Backup file not found: $BACKUP_FILE${NC}"
    echo ""
    echo "📋 Hướng dẫn:"
    echo "  1. Trên SERVER Windows, mở PowerShell/CMD:"
    echo "     docker exec cashback_postgres pg_dump -U postgres -d cashback_platform --no-owner --no-acl > backup_dev.sql"
    echo ""
    echo "  2. Copy file backup_dev.sql về Mac, đặt vào thư mục backups/"
    echo ""
    echo "  3. Chạy lại: ./scripts/sync-db-from-server.sh"
    exit 1
fi

# Check if postgres container is running
if ! docker ps --format '{{.Names}}' | grep -q "$CONTAINER"; then
    echo -e "${YELLOW}⚡ Starting PostgreSQL container...${NC}"
    docker-compose up -d postgres
    echo "Waiting for PostgreSQL to be ready..."
    sleep 5
fi

# Get file size
FILE_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo -e "📁 Backup file: $BACKUP_FILE (${FILE_SIZE})"

# Confirm
echo ""
echo -e "${YELLOW}⚠️  WARNING: Toàn bộ data local sẽ bị thay thế bởi data server!${NC}"
read -p "Tiếp tục? (y/N): " confirm
if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
    echo "❌ Cancelled"
    exit 0
fi

echo ""
echo -e "${YELLOW}🗑️  Dropping existing database...${NC}"
docker exec "$CONTAINER" psql -U "$DB_USER" -c "
    SELECT pg_terminate_backend(pg_stat_activity.pid)
    FROM pg_stat_activity
    WHERE pg_stat_activity.datname = '$DB_NAME'
    AND pid <> pg_backend_pid();
" 2>/dev/null || true

docker exec "$CONTAINER" psql -U "$DB_USER" -c "DROP DATABASE IF EXISTS $DB_NAME;" 2>/dev/null || true
docker exec "$CONTAINER" psql -U "$DB_USER" -c "CREATE DATABASE $DB_NAME;" 2>/dev/null

echo -e "${YELLOW}📥 Restoring database from backup...${NC}"
docker cp "$BACKUP_FILE" "$CONTAINER:/tmp/restore.sql"
docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -f /tmp/restore.sql -q 2>&1 | tail -5

# Cleanup
docker exec "$CONTAINER" rm -f /tmp/restore.sql

echo ""
echo -e "${GREEN}✅ Database synced successfully!${NC}"
echo ""

# Show stats
echo "📊 Database stats:"
docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -c "
    SELECT schemaname, COUNT(*) as tables 
    FROM pg_tables 
    WHERE schemaname = 'public' 
    GROUP BY schemaname;
"

echo ""
echo -e "${GREEN}🚀 Ready to dev! Run: docker-compose up -d backend${NC}"
