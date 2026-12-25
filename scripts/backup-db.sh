#!/usr/bin/env bash
# Daily Postgres dump for CyberQuest 365 (Docker Compose on VPS).
# Cron example (as deploy user):
#   15 3 * * * /home/ubuntu/cyberquest-365/scripts/backup-db.sh >> /var/log/cq365-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."

KEEP_DAYS="${KEEP_DAYS:-14}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/cq365_${STAMP}.sql.gz"

echo "==> dump → $OUT"
docker compose exec -T db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --format=plain' \
  | gzip -c > "$OUT"

echo "==> size $(du -h "$OUT" | cut -f1)"
echo "==> prune backups older than ${KEEP_DAYS} days"
find "$BACKUP_DIR" -name 'cq365_*.sql.gz' -type f -mtime "+${KEEP_DAYS}" -print -delete || true
echo "==> done"
