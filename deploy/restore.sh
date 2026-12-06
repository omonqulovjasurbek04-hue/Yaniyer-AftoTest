#!/usr/bin/env bash
# Destructive: restores a PostgreSQL dump into the configured production database.
# Usage: CONFIRM_RESTORE=yes deploy/restore.sh deploy/backups/eavto-YYYYmmdd-HHMMSS.dump
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
ENV_FILE=deploy/.env.production
COMPOSE_FILE=deploy/docker-compose.prod.yml
DUMP="${1:?Usage: CONFIRM_RESTORE=yes deploy/restore.sh <file.dump>}"

[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE." >&2; exit 1; }
[ -f "$DUMP" ] || { echo "No such backup file: $DUMP" >&2; exit 1; }
if [ "${CONFIRM_RESTORE:-}" != "yes" ]; then
  echo "This will replace data in the production database." >&2
  echo "Create a backup first, then re-run with CONFIRM_RESTORE=yes." >&2
  exit 2
fi

docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T db \
  sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore --clean --if-exists --no-owner --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"' \
  < "$DUMP"
echo "Restore completed. Verify the app and data before accepting traffic."
