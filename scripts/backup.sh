#!/bin/bash

# ===========================================
# Database Backup Script for VunVen
# ===========================================

# Configuration
BACKUP_DIR="$(dirname "$0")/../backups"
CONTAINER_NAME="${POSTGRES_CONTAINER_NAME:-vunven_postgres}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-vunven_platform}"
MAX_BACKUPS=30  # Giữ tối đa 30 bản backup

# Create backup directory if not exists
mkdir -p "$BACKUP_DIR"

# Generate filename with timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.sql"

echo "🔄 Starting backup..."
echo "📁 Backup location: $BACKUP_FILE"

# Run pg_dump inside container
docker exec $CONTAINER_NAME pg_dump -U $DB_USER -d $DB_NAME > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    # Compress the backup
    gzip "$BACKUP_FILE"
    BACKUP_FILE="${BACKUP_FILE}.gz"
    
    # Get file size
    SIZE=$(ls -lh "$BACKUP_FILE" | awk '{print $5}')
    
    echo "✅ Backup completed successfully!"
    echo "📦 File: $BACKUP_FILE"
    echo "📊 Size: $SIZE"
    
    # Remove old backups (keep only MAX_BACKUPS)
    cd "$BACKUP_DIR"
    ls -t backup_*.sql.gz 2>/dev/null | tail -n +$((MAX_BACKUPS + 1)) | xargs -r rm
    
    BACKUP_COUNT=$(ls backup_*.sql.gz 2>/dev/null | wc -l)
    echo "📚 Total backups: $BACKUP_COUNT"
else
    echo "❌ Backup failed!"
    exit 1
fi
