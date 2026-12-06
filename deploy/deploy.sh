#!/usr/bin/env bash
# Run after updating the checkout on the VPS:
#   cd /opt/eavto && git pull --ff-only && ./deploy/deploy.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
ENV_FILE=deploy/.env.production
COMPOSE_FILE=deploy/docker-compose.prod.yml
STATE=deploy/.deployed_tag
PREVIOUS_STATE=deploy/.previous_tag

[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE; copy deploy/.env.production.example and configure it." >&2; exit 1; }
[ -f Backend/package.json ] && [ -f Frontend/package.json ] || {
  echo "Run deploy.sh from a complete repository checkout containing Backend/ and Frontend/." >&2
  exit 1
}
if grep -Eq '^(POSTGRES_PASSWORD|JWT_SECRET)=CHANGE_ME' "$ENV_FILE"; then
  echo "Replace the example database password and JWT secret in $ENV_FILE before deploying." >&2
  exit 1
fi
command -v docker >/dev/null || { echo "Docker is required." >&2; exit 1; }
docker compose version >/dev/null

compose() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }
log() { echo "[deploy $(date +%H:%M:%S)] $*"; }

healthy() {
  for _ in $(seq 1 30); do
    if curl -fsS --max-time 5 http://127.0.0.1:5000/api/health/live >/dev/null \
      && curl -fsS --max-time 5 http://127.0.0.1:8080/ >/dev/null; then
      return 0
    fi
    sleep 4
  done
  return 1
}

PREVIOUS="$(cat "$STATE" 2>/dev/null || true)"

if [ "${1:-}" = "--rollback" ]; then
  ROLLBACK_TO="$(cat "$PREVIOUS_STATE" 2>/dev/null || true)"
  [ -n "$PREVIOUS" ] && [ -n "$ROLLBACK_TO" ] || {
    echo "No previous deployment is available to roll back to." >&2
    exit 1
  }
  log "Rolling back $PREVIOUS to $ROLLBACK_TO"
  export IMAGE_TAG="$ROLLBACK_TO"
  compose up -d --no-build --no-deps api web
  if healthy; then
    printf '%s\n' "$PREVIOUS" > "$PREVIOUS_STATE"
    printf '%s\n' "$ROLLBACK_TO" > "$STATE"
    log "Rollback is healthy: $ROLLBACK_TO"
    exit 0
  fi
  compose logs --tail=50 api >&2 || true
  log "Rollback is unhealthy; inspect the server before further changes."
  exit 1
fi
[ "$#" -eq 0 ] || { echo "Usage: deploy.sh [--rollback]" >&2; exit 1; }

TAG="$(git rev-parse --short HEAD)"
[[ "$TAG" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "Invalid image tag: $TAG" >&2; exit 1; }
export IMAGE_TAG="$TAG"

# Validate all required Compose variables before touching the running services.
compose config --quiet
log "Deploying source revision $TAG (previous: ${PREVIOUS:-none})"

mkdir -p deploy/backups
if [ -n "$(compose ps --status running -q db)" ]; then
  bash ./deploy/backup.sh deploy/backups/pre-deploy
fi

compose build migrate api web
compose up -d --no-build --remove-orphans

if healthy; then
  if [ -n "$PREVIOUS" ] && [ "$PREVIOUS" != "$TAG" ]; then
    printf '%s\n' "$PREVIOUS" > "$PREVIOUS_STATE"
  fi
  printf '%s\n' "$TAG" > "$STATE"
  log "Deployment is healthy: $TAG"
  if ! docker image prune -f >/dev/null; then
    log "WARNING: could not prune dangling Docker images."
  fi
  exit 0
fi

log "Deployment is unhealthy. Recent API logs:"
compose logs --tail=50 api >&2 || true
if [ -n "$PREVIOUS" ]; then
  log "Restoring previous application images: $PREVIOUS"
  export IMAGE_TAG="$PREVIOUS"
  compose up -d --no-build --no-deps api web
  if healthy; then
    log "Previous application version is healthy. Database migrations are not rolled back."
  else
    compose logs --tail=50 api >&2 || true
    log "Previous version is also unhealthy; manual recovery is required."
  fi
fi
exit 1
