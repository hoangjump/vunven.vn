#!/bin/bash
# =============================================================================
# VunVen Database Backup Script
# - pg_dump with timestamp filename
# - gzip compress
# - Upload to Cloudflare R2 via rclone (S3-compatible)
# - Delete backups older than 7 days on R2
# - Log success/failure with timestamp
# =============================================================================

set -euo pipefail

# Configuration
BACKUP_DIR="/backups"
LOG_FILE="/var/log/backup/backup.log"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILENAME="vunven_platform_${TIMESTAMP}.sql.gz"
BACKUP_PATH="${BACKUP_DIR}/${BACKUP_FILENAME}"
R2_REMOTE="r2:${R2_BUCKET_NAME}/db-backups"
RETENTION_DAYS=7

# Logging helper
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "${LOG_FILE}"
}

log "=========================================="
log "Starting backup: ${BACKUP_FILENAME}"

# Step 1: pg_dump + gzip
log "Running pg_dump..."
if pg_dump -h "${PGHOST}" -p "${PGPORT:-5432}" -U "${PGUSER}" -d "${PGDATABASE}" --no-owner --no-acl | gzip > "${BACKUP_PATH}"; then
    FILESIZE=$(ls -lh "${BACKUP_PATH}" | awk '{print $5}')
    log "✅ pg_dump OK: ${BACKUP_FILENAME} (${FILESIZE})"
else
    log "❌ pg_dump FAILED"
    rm -f "${BACKUP_PATH}"
    exit 1
fi

# Step 2: Upload to R2
log "Uploading to R2: ${R2_REMOTE}/${BACKUP_FILENAME}"
if rclone copy "${BACKUP_PATH}" "${R2_REMOTE}/" --s3-no-check-bucket 2>&1 | tee -a "${LOG_FILE}"; then
    log "✅ Upload OK: ${R2_REMOTE}/${BACKUP_FILENAME}"
else
    log "❌ Upload FAILED"
    exit 1
fi

# Step 3: Cleanup old backups on R2 (older than 7 days)
log "Cleaning up backups older than ${RETENTION_DAYS} days on R2..."
if rclone delete "${R2_REMOTE}/" --min-age "${RETENTION_DAYS}d" --s3-no-check-bucket 2>&1 | tee -a "${LOG_FILE}"; then
    log "✅ R2 cleanup done"
else
    log "⚠️  R2 cleanup failed (non-critical)"
fi

# Step 4: Cleanup local backups (keep last 5)
log "Cleaning up local backups (keeping last 5)..."
cd "${BACKUP_DIR}"
ls -t vunven_platform_*.sql.gz 2>/dev/null | tail -n +6 | xargs -r rm -f
LOCAL_COUNT=$(ls vunven_platform_*.sql.gz 2>/dev/null | wc -l)
log "📚 Local backups: ${LOCAL_COUNT}"

# Step 5: List R2 backups count
R2_COUNT=$(rclone ls "${R2_REMOTE}/" --s3-no-check-bucket 2>/dev/null | wc -l || echo "?")
log "☁️  R2 backups: ${R2_COUNT}"

log "✅ Backup complete: ${BACKUP_FILENAME}"
log "=========================================="
