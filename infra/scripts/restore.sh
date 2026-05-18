#!/bin/bash
# =============================================================================
# VunVen Restore from R2 Backup
# Usage: ./infra/scripts/restore.sh <backup_filename>
# Example: ./infra/scripts/restore.sh vunven_platform_20240101_020000.sql.gz
#
# WARNING: This will DROP and recreate the database!
# Runs on Server 2 only.
# =============================================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[RESTORE]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

BACKUP_FILE="${1:-}"

if [ -z "${BACKUP_FILE}" ]; then
    echo "Usage: $0 <backup_filename>"
    echo ""
    echo "Available backups on R2:"
    docker exec vunven_backup_cron rclone ls "r2:${R2_BACKUP_BUCKET_NAME:-vunven-backups}/db-backups/" --s3-no-check-bucket 2>/dev/null | sort -k2 | tail -20
    echo ""
    echo "Available local backups:"
    docker exec vunven_backup_cron ls -lht /backups/ 2>/dev/null | head -10
    exit 1
fi

# Check containers
if ! docker ps --format '{{.Names}}' | grep -q "vunven_postgres"; then
    error "PostgreSQL container (vunven_postgres) is not running."
fi

if ! docker ps --format '{{.Names}}' | grep -q "vunven_backup_cron"; then
    error "Backup container (vunven_backup_cron) is not running."
fi

# Confirm
warn "⚠️  WARNING: This will DROP and recreate the vunven_platform database!"
warn "Backup file: ${BACKUP_FILE}"
echo ""
read -p "Are you sure? Type 'yes' to continue: " CONFIRM
if [ "${CONFIRM}" != "yes" ]; then
    log "Aborted."
    exit 0
fi

# Step 1: Download from R2 if not local
LOCAL_PATH="/backups/${BACKUP_FILE}"
if ! docker exec vunven_backup_cron test -f "${LOCAL_PATH}"; then
    log "Downloading ${BACKUP_FILE} from R2..."
    docker exec vunven_backup_cron rclone copy \
        "r2:${R2_BACKUP_BUCKET_NAME:-vunven-backups}/db-backups/${BACKUP_FILE}" \
        /backups/ \
        --s3-no-check-bucket
    
    if ! docker exec vunven_backup_cron test -f "${LOCAL_PATH}"; then
        error "Failed to download ${BACKUP_FILE} from R2"
    fi
    log "✅ Downloaded from R2"
else
    log "Using local backup: ${LOCAL_PATH}"
fi

# Step 2: Stop backend services
log "Stopping backend services..."
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="${SCRIPT_DIR}/../server2"
docker compose -f "${COMPOSE_DIR}/docker-compose.yml" --env-file "${COMPOSE_DIR}/.env" stop backend frontend 2>/dev/null || true

# Step 3: Drop and recreate database
log "Dropping and recreating database..."
docker exec vunven_postgres psql -U postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'vunven_platform' AND pid <> pg_backend_pid();" 2>/dev/null || true
docker exec vunven_postgres psql -U postgres -c "DROP DATABASE IF EXISTS vunven_platform;"
docker exec vunven_postgres psql -U postgres -c "CREATE DATABASE vunven_platform OWNER postgres;"

# Step 4: Restore
log "Restoring from ${BACKUP_FILE}..."
if [[ "${BACKUP_FILE}" == *.gz ]]; then
    docker exec vunven_backup_cron bash -c "gunzip -c '${LOCAL_PATH}' | psql -h postgres -U \${PGUSER} -d \${PGDATABASE}"
else
    docker exec vunven_backup_cron bash -c "psql -h postgres -U \${PGUSER} -d \${PGDATABASE} < '${LOCAL_PATH}'"
fi

# Step 5: Restart services
log "Restarting services..."
docker compose -f "${COMPOSE_DIR}/docker-compose.yml" --env-file "${COMPOSE_DIR}/.env" up -d backend frontend

# Step 6: Verify
sleep 10
if curl -sf http://localhost:3000/api/v1/health > /dev/null 2>&1; then
    log "✅ Restore complete! Backend is healthy."
else
    warn "⚠️  Backend not responding yet — may need more time to start"
fi

log "=========================================="
log "Restore finished: ${BACKUP_FILE}"
log "=========================================="
