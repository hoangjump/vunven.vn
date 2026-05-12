#!/bin/bash

# ===========================================
# Database Restore Script for VunVen
# ===========================================

BACKUP_DIR="$(dirname "$0")/../backups"
CONTAINER_NAME="${POSTGRES_CONTAINER_NAME:-vunven_postgres}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-vunven_platform}"

# Check if backup file is provided
if [ -z "$1" ]; then
    echo "📚 Available backups:"
    echo "===================="
    ls -lht "$BACKUP_DIR"/backup_*.sql.gz 2>/dev/null | head -10
    echo ""
    echo "Usage: ./restore.sh <backup_file.sql.gz>"
    echo "Example: ./restore.sh backups/backup_20260128_143000.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"

# Check if file exists
if [ ! -f "$BACKUP_FILE" ]; then
    # Try with backup dir prefix
    BACKUP_FILE="$BACKUP_DIR/$1"
    if [ ! -f "$BACKUP_FILE" ]; then
        echo "❌ Backup file not found: $1"
        exit 1
    fi
fi

echo "⚠️  WARNING: This will REPLACE ALL DATA in the database!"
echo "📁 Restore from: $BACKUP_FILE"
read -p "Are you sure? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "❌ Restore cancelled."
    exit 1
fi

echo "🔄 Starting restore..."

# Decompress and restore
if [[ "$BACKUP_FILE" == *.gz ]]; then
    gunzip -c "$BACKUP_FILE" | docker exec -i $CONTAINER_NAME psql -U $DB_USER -d $DB_NAME
else
    docker exec -i $CONTAINER_NAME psql -U $DB_USER -d $DB_NAME < "$BACKUP_FILE"
fi

if [ $? -eq 0 ]; then
    echo "✅ Restore completed successfully!"
else
    echo "❌ Restore failed!"
    exit 1
fi
