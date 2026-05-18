#!/bin/bash
# =============================================================================
# VunVen Check Backup Logs
# Usage: ./infra/scripts/check-backup-logs.sh [lines]
# Default: last 50 lines
# =============================================================================

LINES="${1:-50}"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}[BACKUP LOGS]${NC} Last ${LINES} lines"
echo "=========================================="

if ! docker ps --format '{{.Names}}' | grep -q "vunven_backup_cron"; then
    echo -e "${RED}[ERROR]${NC} Backup container (vunven_backup_cron) is not running."
    echo "Are you on Server 2?"
    exit 1
fi

# Show backup log file
docker exec vunven_backup_cron tail -n "${LINES}" /var/log/backup/backup.log 2>/dev/null || {
    echo -e "${YELLOW}[WARN]${NC} No log file found. Showing container logs instead:"
    docker logs vunven_backup_cron --tail "${LINES}"
}

echo ""
echo "=========================================="
echo -e "${GREEN}Local backups:${NC}"
docker exec vunven_backup_cron ls -lht /backups/vunven_platform_*.sql.gz 2>/dev/null | head -10 || echo "  (none)"

echo ""
echo -e "${GREEN}R2 backups (latest 10):${NC}"
docker exec vunven_backup_cron rclone ls "r2:${R2_BACKUP_BUCKET_NAME:-vunven-backups}/db-backups/" --s3-no-check-bucket 2>/dev/null | sort -k2 | tail -10 || echo "  (unable to list — check R2 credentials)"
