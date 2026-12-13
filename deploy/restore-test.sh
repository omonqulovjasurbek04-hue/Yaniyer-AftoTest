#!/usr/bin/env bash
# Non-destructive restore check: restores a backup into a scratch database and counts tables/users.
# The production database is never touched. Usage: deploy/restore-test.sh deploy/backups/eavto-XXXX.dump[.enc]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
ENV_FILE=deploy/.env.production
COMPOSE_FILE=deploy/docker-compose.prod.yml
DUMP="${1:?Usage: deploy/restore-test.sh <file.dump[.enc]>}"
[ -f "$ENV_FILE" ] && [ -f "$DUMP" ] || { echo "Missing env file or backup." >&2; exit 1; }
compose() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

if [[ "$DUMP" == *.enc ]]; then
  : "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
  tmpdump="$(mktemp)"
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:BACKUP_PASSPHRASE -in "$DUMP" -out "$tmpdump"
  DUMP="$tmpdump"
  trap 'rm -f -- "$tmpdump"' EXIT
fi

SCRATCH="restore_test_$(date +%s)"
compose exec -T db sh -c "createdb -U \"\$POSTGRES_USER\" $SCRATCH"
trap 'compose exec -T db sh -c "dropdb -U \"\$POSTGRES_USER\" --if-exists '"$SCRATCH"'" || true; rm -f -- "${tmpdump:-}"' EXIT
compose exec -T db sh -c "pg_restore --no-owner -U \"\$POSTGRES_USER\" -d $SCRATCH" < "$DUMP"
tables="$(compose exec -T db sh -c "psql -U \"\$POSTGRES_USER\" -d $SCRATCH -Atc \"select count(*) from information_schema.tables where table_schema='public'\"")"
users="$(compose exec -T db sh -c "psql -U \"\$POSTGRES_USER\" -d $SCRATCH -Atc 'select count(*) from \"users\"'")"
echo "Restore OK: $tables tables, $users users in scratch DB $SCRATCH (dropped on exit)."
