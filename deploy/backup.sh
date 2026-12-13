#!/usr/bin/env bash
# Atomic PostgreSQL backup from the production Compose database.
# Usage: deploy/backup.sh [output-directory]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
ENV_FILE=deploy/.env.production
COMPOSE_FILE=deploy/docker-compose.prod.yml
DIR="${1:-deploy/backups}"

[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE." >&2; exit 1; }
mkdir -p "$DIR"
compose() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

file="$DIR/eavto-$(date +%Y%m%d-%H%M%S).dump"
tmp="$(mktemp "$DIR/.backup-XXXXXX")"
trap 'rm -f -- "$tmp"' EXIT
compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner' > "$tmp"
mv -- "$tmp" "$file"
trap - EXIT
# BACKUP_PASSPHRASE (from the environment, never on the command line) encrypts the dump; copy the .enc file off the server.
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:BACKUP_PASSPHRASE -in "$file" -out "$file.enc"
  rm -f -- "$file"
  file="$file.enc"
else
  echo "WARNING: BACKUP_PASSPHRASE is not set; the backup is stored unencrypted." >&2
fi
echo "Backup written: $file ($(wc -c < "$file") bytes)"

mapfile -t old_files < <(find "$DIR" -maxdepth 1 -type f -name 'eavto-*.dump*' -printf '%T@ %p\n' | sort -rn | awk 'NR > 14 {$1=""; sub(/^ /, ""); print}')
for old in "${old_files[@]}"; do
  rm -f -- "$old"
done
