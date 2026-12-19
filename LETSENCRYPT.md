# Let's Encrypt — CyberQuest 365

Production domain: **https://cyberquest365.horizons237.info/**

Certificates are managed on the VPS with
[vps_ssl_manager](https://github.com/horizons237-admin/vps_ssl_manager) (Certbot snap, HTTP-01 webroot)
and/or standard Certbot for the DNS name.

## Repo integration

- `docker-compose.yml` (`web`): `./certs:/etc/nginx/certs:ro` and `./acme-webroot:/var/www/acme:ro`
- `apps/web/nginx.conf`: port 80 serves `/.well-known/acme-challenge/` from `/var/www/acme`, redirects everything else to HTTPS
- `certs/` and `acme-webroot/` are git-ignored — never commit keys
- `scripts/check-tls.sh` — monitoring + optional **email alerts**
- `scripts/install-tls-alerts.sh` — installs cron + alert wrapper
- `scripts/msmtp.rc.example` — SMTP client config template

## After HTTPS works

In `.env`:

```bash
COOKIE_SECURE=true
CORS_ORIGIN=https://cyberquest365.horizons237.info
PUBLIC_URL=https://cyberquest365.horizons237.info
```

Then `docker compose up -d api web`.

## Renewal (Certbot)

```bash
systemctl list-timers | grep -i certbot || true
sudo /snap/bin/certbot renew --dry-run
sudo /snap/bin/certbot certificates
```

After a successful renew, reload nginx:

```bash
docker compose exec web nginx -s reload
```

## TLS monitoring + email alerts

### 1) Configure SMTP (msmtp)

```bash
sudo apt-get update
sudo apt-get install -y msmtp msmtp-mta mailutils

cd /home/ubuntu/cyberquest-365
sudo cp scripts/msmtp.rc.example /etc/msmtprc
sudo nano /etc/msmtprc   # set host, user, password, from
sudo chmod 600 /etc/msmtprc

# Test delivery
echo "CyberQuest TLS mail test $(date -u)" | mail -s "[CQ365] mail test" you@example.com
```

### 2) Install daily check + alerts

```bash
cd /home/ubuntu/cyberquest-365
git pull
chmod +x scripts/check-tls.sh scripts/install-tls-alerts.sh

export TLS_ALERT_TO=you@example.com
# optional:
# export TLS_ALERT_FROM=noreply@horizons237.info
# export TLS_ALERT_ON=both    # critical | warning | both

sudo -E bash scripts/install-tls-alerts.sh

# Manual test (should exit 0 while cert has >21 days)
sudo -u ubuntu /usr/local/bin/cyberquest-tls-check
echo exit=$?
```

### 3) Script behaviour

| Days left / health | Level | Exit | Email |
|--------------------|--------|------|--------|
| ≥ 21 and health 200 | OK | 0 | no |
| < 21 | WARNING | 1 | yes (if `TLS_ALERT_ON=both` or `warning`) |
| < 7 or HTTPS/cert fail | CRITICAL | 2 | yes |

Env vars:

- `TLS_HOST` (default `cyberquest365.horizons237.info`)
- `TLS_ALERT_TO` — recipient (required for mail)
- `TLS_ALERT_FROM` — sender
- `TLS_ALERT_ON` — `critical` | `warning` | `both`
- `TLS_WARN_DAYS` / `TLS_CRIT_DAYS` — thresholds (21 / 7)

Logs: `/var/log/cyberquest-tls.log`

### 4) External uptime (optional)

Point UptimeRobot / Better Stack / Healthchecks.io at:

- `https://cyberquest365.horizons237.info/api/health` (HTTP 200)
- SSL certificate expiry monitor on the same host

## Fresh setup (historical)

Prefer issuing for the DNS name `cyberquest365.horizons237.info` once DNS points at the VPS. See `vps_ssl_manager` for HTTP-01 webroot issue/deploy/hooks.
