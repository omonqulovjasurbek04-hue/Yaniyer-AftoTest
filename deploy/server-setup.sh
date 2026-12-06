#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu 22.04/24.04 VPS. Run from the checked-out repo as root:
#   sudo bash /opt/eavto/deploy/server-setup.sh example.uz
set -euo pipefail

DOMAIN="${1:?Usage: server-setup.sh <domain>, e.g. example.uz}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"
APP_DIR="${APP_DIR:-/opt/eavto}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"

[ "$(id -u)" -eq 0 ] || { echo "Run as root (sudo)." >&2; exit 1; }
[[ "$DOMAIN" =~ ^([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$ ]] || {
  echo "Use a valid domain name without a scheme or path." >&2
  exit 1
}
[ "$(realpath -m "$APP_DIR")" = "$REPO_ROOT" ] || {
  echo "Run this script from the repository at $APP_DIR (current repo: $REPO_ROOT)." >&2
  exit 1
}
for file in Backend/package.json Frontend/package.json Data/web/questions.json deploy/docker-compose.prod.yml; do
  [ -f "$APP_DIR/$file" ] || { echo "Repository file is missing: $APP_DIR/$file" >&2; exit 1; }
done

echo "== E-Avto Test VPS setup for $DOMAIN"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl gnupg ufw nginx certbot python3-certbot-nginx unattended-upgrades fail2ban git cron

if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
fi
usermod -aG sudo,docker "$DEPLOY_USER"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
if [ -f /root/.ssh/authorized_keys ]; then
  cat /root/.ssh/authorized_keys >> "/home/$DEPLOY_USER/.ssh/authorized_keys"
  sort -u -o "/home/$DEPLOY_USER/.ssh/authorized_keys" "/home/$DEPLOY_USER/.ssh/authorized_keys"
  chown "$DEPLOY_USER:$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh/authorized_keys"
  chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys"
fi

ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$APP_DIR/deploy/backups"
chown -R "$DEPLOY_USER:$DEPLOY_USER" "$APP_DIR"
chmod +x "$APP_DIR/deploy/"*.sh
if [ ! -f "$APP_DIR/deploy/.env.production" ]; then
  cp "$APP_DIR/deploy/.env.production.example" "$APP_DIR/deploy/.env.production"
  sed -i \
    -e "s#https://api.example.uz/api#https://api.$DOMAIN/api#g" \
    -e "s#https://api.example.uz#https://api.$DOMAIN#g" \
    -e "s#https://www.example.uz#https://www.$DOMAIN#g" \
    -e "s#https://example.uz#https://$DOMAIN#g" \
    -e "s#no-reply@example.uz#no-reply@$DOMAIN#g" \
    "$APP_DIR/deploy/.env.production"
fi
chmod 600 "$APP_DIR/deploy/.env.production"

mkdir -p /etc/nginx/snippets
{
  echo "# Cloudflare edge ranges; requests from other clients keep their socket IP."
  for ip in $(curl -fsS https://www.cloudflare.com/ips-v4) $(curl -fsS https://www.cloudflare.com/ips-v6); do
    echo "set_real_ip_from $ip;"
  done
  echo "real_ip_header CF-Connecting-IP;"
} > /etc/nginx/snippets/cloudflare-realip.conf
sed "s/__DOMAIN__/$DOMAIN/g" "$APP_DIR/deploy/nginx/eavto.conf.template" > /etc/nginx/sites-available/eavto.conf
ln -sf /etc/nginx/sites-available/eavto.conf /etc/nginx/sites-enabled/eavto.conf
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx
systemctl reload nginx

cat > /etc/cron.d/eavto-backup <<CRON
30 3 * * * $DEPLOY_USER cd $APP_DIR && bash $APP_DIR/deploy/backup.sh $APP_DIR/deploy/backups/daily >> /var/log/eavto-backup.log 2>&1
CRON
chmod 644 /etc/cron.d/eavto-backup
systemctl enable --now cron

cat <<DONE

== Server setup complete
1. Edit secrets and database password: nano $APP_DIR/deploy/.env.production
   Generate secrets with: openssl rand -hex 32
2. Point DNS A records for @, www and api to this server.
3. Issue TLS certificates:
   certbot --nginx -d $DOMAIN -d www.$DOMAIN -d api.$DOMAIN
   Then verify: certbot renew --dry-run
4. Deploy as $DEPLOY_USER:
   cd $APP_DIR && git pull --ff-only && bash deploy/deploy.sh
5. Verify SSH key login as $DEPLOY_USER before disabling root/password SSH login.
   The deploy user is in the docker group, which grants root-equivalent access.

Logs: docker compose --env-file deploy/.env.production -f deploy/docker-compose.prod.yml logs -f
DONE
