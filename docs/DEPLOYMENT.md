# VPS deployment

This deployment runs on an Ubuntu 22.04/24.04 VPS using Docker Compose. PostgreSQL and Redis stay on the private Compose network; host nginx is the only public entry point. Use a server with at least 2 GB RAM (4 GB recommended for the first image build).

## 1. Prepare the server

Point DNS A records for `example.uz`, `www.example.uz`, and `api.example.uz` to the server. For a public repository, clone it to `/opt/eavto`, then run setup as root:

```sh
sudo git clone <repository-url> /opt/eavto
cd /opt/eavto
sudo bash deploy/server-setup.sh example.uz
```

For a private repository, create the `deploy` account first, install its read-only GitHub deploy key under `/home/deploy/.ssh/`, create `/opt/eavto` owned by `deploy`, and clone the repository there as that user. Then run the setup script as root.

The setup script installs Docker, nginx, Certbot and UFW, creates the `deploy` account, and installs the host nginx config. It does not configure SSH password access or obtain certificates.

## 2. Configure secrets and TLS

Edit `/opt/eavto/deploy/.env.production`. Replace the PostgreSQL password and `JWT_SECRET`; generate URL-safe random values with:

```sh
openssl rand -hex 32
```

Use the first value for `POSTGRES_PASSWORD`, and another for `JWT_SECRET`. Do not use quotes or spaces in the PostgreSQL password because it is also used in the internal database URL. Keep the environment file private (`chmod 600`). Configure optional SMTP and S3 values only if those services are in use. Local media uploads are disabled by default.

To create the first superadmin automatically, set `BOOTSTRAP_ADMIN_PHONE` and a unique `BOOTSTRAP_ADMIN_PASSWORD` (at least 10 characters) before the first deployment. Remove the password from the environment file after bootstrap. If you leave these empty, register an account first, set its phone in `BOOTSTRAP_ADMIN_PHONE`, and deploy again to promote that account.

After DNS points to the server, request certificates:

```sh
sudo certbot --nginx -d example.uz -d www.example.uz -d api.example.uz
sudo certbot renew --dry-run
```

Cloudflare proxying is supported; if enabled, set its SSL/TLS mode to **Full (strict)**. The application allows site requests from the `CLIENT_URL` origins configured in the environment file.

## 3. Deploy

Log in as `deploy` (or another account in the Docker group), then build and start the application from the repository root:

```sh
cd /opt/eavto
bash deploy/deploy.sh
```

The script validates Compose configuration, makes an atomic pre-deploy database backup when a database is already running, builds the API, migration and web images on the server, applies Prisma migrations, and checks both API and web health. The API and web containers bind only to `127.0.0.1`; do not open ports 5000 or 8080 in the firewall.

The backend no longer uses Telegram. Legacy Telegram database tables and columns are intentionally retained in this release so older instances remain compatible during rollout; remove them only in a separate migration after all older instances have stopped.

For later updates:

```sh
cd /opt/eavto
git pull --ff-only
bash deploy/deploy.sh
```

The running application images are tagged with the checked-out Git revision. To restore the previously deployed application images:

```sh
bash deploy/deploy.sh --rollback
```

Rollback does not reverse database migrations. Keep schema migrations backward-compatible with the previous application version.

## Operations

```sh
docker compose --env-file deploy/.env.production -f deploy/docker-compose.prod.yml ps
docker compose --env-file deploy/.env.production -f deploy/docker-compose.prod.yml logs -f
bash deploy/backup.sh
```

Daily database backups are written to `deploy/backups/daily/`; the newest 14 are retained. Before a restore, make a separate backup and verify the dump file:

```sh
CONFIRM_RESTORE=yes bash deploy/restore.sh deploy/backups/daily/eavto-YYYYmmdd-HHMMSS.dump
```

Restoring is destructive. After restoring, verify the site, sign-in and database contents manually.
