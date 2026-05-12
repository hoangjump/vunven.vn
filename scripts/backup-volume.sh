#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-$(cd "$(dirname "$0")/.." && pwd)/backups/volumes}"
VOLUME_NAME="${POSTGRES_VOLUME_NAME:-vunvenvn_postgres_data}"
POSTGRES_SERVICE="${POSTGRES_SERVICE:-postgres}"
MAX_BACKUPS="${MAX_VOLUME_BACKUPS:-10}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="$BACKUP_DIR/postgres_volume_${TIMESTAMP}.tar.gz"

mkdir -p "$BACKUP_DIR"

if ! docker volume inspect "$VOLUME_NAME" >/dev/null 2>&1; then
  echo "Volume not found: $VOLUME_NAME"
  echo "Run: docker volume ls | grep postgres"
  exit 1
fi

WAS_RUNNING=0
if docker compose ps --status running --services 2>/dev/null | grep -qx "$POSTGRES_SERVICE"; then
  WAS_RUNNING=1
  echo "Stopping $POSTGRES_SERVICE for a consistent raw volume backup..."
  docker compose stop "$POSTGRES_SERVICE"
fi

cleanup() {
  if [ "$WAS_RUNNING" -eq 1 ]; then
    echo "Starting $POSTGRES_SERVICE..."
    docker compose start "$POSTGRES_SERVICE" >/dev/null
  fi
}
trap cleanup EXIT

echo "Backing up Docker volume: $VOLUME_NAME"
echo "Output: $BACKUP_FILE"

docker run --rm \
  -v "$VOLUME_NAME:/volume:ro" \
  -v "$BACKUP_DIR:/backup" \
  alpine \
  tar czf "/backup/$(basename "$BACKUP_FILE")" -C /volume .

SIZE="$(ls -lh "$BACKUP_FILE" | awk '{print $5}')"
ln -sf "$(basename "$BACKUP_FILE")" "$BACKUP_DIR/latest-postgres-volume.tar.gz"

find "$BACKUP_DIR" -maxdepth 1 -name 'postgres_volume_*.tar.gz' -type f \
  | sort -r \
  | tail -n +$((MAX_BACKUPS + 1)) \
  | xargs -r rm -f

echo "Volume backup completed: $BACKUP_FILE ($SIZE)"
echo "Latest symlink: $BACKUP_DIR/latest-postgres-volume.tar.gz"
