#!/bin/bash
# =============================================================================
# VunVen Manual Backup Trigger
# Usage: ./infra/scripts/backup-now.sh
# Runs on Server 2 only (where backup container exists)
# =============================================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[BACKUP]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# Check if backup container is running
if ! docker ps --format '{{.Names}}' | grep -q "vunven_backup_cron"; then
    error "Backup container (vunven_backup_cron) is not running. Are you on Server 2?"
fi

log "Triggering manual backup..."
log "=========================================="

docker exec vunven_backup_cron /usr/local/bin/backup.sh

log "=========================================="
log "✅ Manual backup complete!"
log ""
log "Check logs: ./infra/scripts/check-backup-logs.sh"
