#!/bin/bash

# ===========================================
# Smart Database Initialization
# ===========================================
# Chạy tự động khi postgres container khởi tạo DB mới (volume trống).
#
# Logic:
#   1. Tìm backup mới nhất trong /backups
#   2. Nếu có → restore từ backup (đã có full schema + data)
#   3. Nếu không có → chạy migrations + seeds (fresh setup)
# ===========================================

set -e

BACKUP_DIR="/backups"
MIGRATION_DIR="/migrations"
SEED_DIR="/seeds"

echo ""
echo "=========================================="
echo "🚀 Cashback Platform — DB Init"
echo "=========================================="

# --- Tìm backup mới nhất ---
LATEST_BACKUP=$(ls -t "$BACKUP_DIR"/backup_*.sql.gz 2>/dev/null | head -1)

if [ -n "$LATEST_BACKUP" ]; then
    echo "📦 Found backup: $(basename "$LATEST_BACKUP")"
    SIZE=$(ls -lh "$LATEST_BACKUP" | awk '{print $5}')
    echo "📊 Size: $SIZE"
    echo ""
    echo "📥 Restoring from backup..."

    gunzip -c "$LATEST_BACKUP" | psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" --quiet 2>&1 | tail -5

    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Backup restored successfully!"
        echo "⏭️  Skipping migrations (backup includes full schema + data)"
        echo "=========================================="
        echo ""
        exit 0
    else
        echo ""
        echo "⚠️  Backup restore failed! Falling back to migrations..."
        echo ""
    fi
else
    echo "📋 No backup found in $BACKUP_DIR"
    echo "🔧 Running fresh setup with migrations..."
    echo ""
fi

# --- Chạy migrations ---
MIGRATION_COUNT=0
MIGRATION_ERRORS=0

for f in "$MIGRATION_DIR"/*.sql; do
    [ -f "$f" ] || continue
    BASENAME=$(basename "$f")
    echo "▶ Migration: $BASENAME"

    if psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f "$f" --quiet 2>&1 | grep -i "error" > /dev/null; then
        echo "  ⚠️  Warning in $BASENAME (may be OK if using IF NOT EXISTS)"
        MIGRATION_ERRORS=$((MIGRATION_ERRORS + 1))
    fi

    MIGRATION_COUNT=$((MIGRATION_COUNT + 1))
done

echo ""
echo "📊 Migrations: $MIGRATION_COUNT total, $MIGRATION_ERRORS with warnings"

# --- Chạy seeds ---
SEED_COUNT=0

for f in "$SEED_DIR"/*.sql; do
    [ -f "$f" ] || continue
    BASENAME=$(basename "$f")
    echo "🌱 Seed: $BASENAME"
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f "$f" --quiet 2>&1 | tail -3
    SEED_COUNT=$((SEED_COUNT + 1))
done

echo ""
echo "=========================================="
echo "✅ DB Init completed!"
echo "   Migrations: $MIGRATION_COUNT | Seeds: $SEED_COUNT"
echo "=========================================="
echo ""
