#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-$(cd "$(dirname "$0")/.." && pwd)/backups/volumes}"
VOLUME_NAME="${POSTGRES_VOLUME_NAME:-vunvenvn_postgres_data}"
POSTGRES_SERVICE="${POSTGRES_SERVICE:-postgres}"

if [ "${1:-}" = "" ]; then
  echo "Available volume backups:"
  ls -lht "$BACKUP_DIR"/postgres_volume_*.tar.gz 2>/dev/null | head -10 || true
  echo ""
  echo "Usage: ./scripts/restore-volume.sh <backup.tar.gz>"
  echo "Example: ./scripts/restore-volume.sh backups/volumes/latest-postgres-volume.tar.gz"
  exit 1
fi

BACKUP_FILE="$1"
if [ ! -f "$BACKUP_FILE" ]; then
  BACKUP_FILE="$BACKUP_DIR/$1"
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $1"
  exit 1
fi

cat <<EOF
WARNING: This restores the raw Postgres Docker volume and will replace current local DB files.
Service: $POSTGRES_SERVICE
Volume:  $VOLUME_NAME
Backup:  $BACKUP_FILE
EOF

read -r -p "Type RESTORE to continue: " CONFIRM
if [ "$CONFIRM" != "RESTORE" ]; then
  echo "Restore cancelled."
  exit 1
fi

echo "Stopping $POSTGRES_SERVICE..."
docker compose stop "$POSTGRES_SERVICE"

if ! docker volume inspect "$VOLUME_NAME" >/dev/null 2>&1; then
  echo "Creating volume $VOLUME_NAME..."
  docker volume create "$VOLUME_NAME" >/dev/null
fi

echo "Clearing volume contents..."
docker run --rm -v "$VOLUME_NAME:/volume" alpine sh -c 'rm -rf /volume/* /volume/.[!.]* /volume/..?* 2>/dev/null || true'

echo "Restoring $BACKUP_FILE into $VOLUME_NAME..."
docker run --rm \
  -v "$VOLUME_NAME:/volume" \
  -v "$(cd "$(dirname "$BACKUP_FILE")" && pwd):/backup" \
  alpine \
  sh -c "cd /volume && tar xzf /backup/$(basename "$BACKUP_FILE")"

echo "Starting $POSTGRES_SERVICE..."
docker compose up -d "$POSTGRES_SERVICE"

echo "Volume restore completed."
