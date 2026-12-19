# Let's Encrypt — CyberQuest 365

Production domain: **https://cyberquest365.horizons237.info/**

Certificates are managed on the VPS with
[vps_ssl_manager](https://github.com/horizons237-admin/vps_ssl_manager) (Certbot snap, HTTP-01 webroot)
and/or standard Certbot for the DNS name.

## Repo integration

- `docker-compose.yml` (`web`): `./certs:/etc/nginx/certs:ro` and `./acme-webroot:/var/www/acme:ro`
- `apps/web/nginx.conf`: port 80 serves `/.well-known/acme-challenge/` from `/var/www/acme`, redirects everything else to HTTPS
- `certs/` and `acme-webroot/` are git-ignored — never commit keys
- `scripts/check-tls.sh` — monitoring script (see below)

## After HTTPS works

In `.env`:

```bash
COOKIE_SECURE=true
CORS_ORIGIN=https://cyberquest365.horizons237.info
PUBLIC_URL=https://cyberquest365.horizons237.info
```

Then `docker compose up -d api web`.

## Renewal (Certbot)

Certbot snap installs a systemd timer. Verify:

```bash
systemctl list-timers | grep -i certbot || true
sudo /snap/bin/certbot renew --dry-run
sudo /snap/bin/certbot certificates
```

If you use `vps_ssl_manager` deploy hooks, also:

```bash
sudo python3 vps_ssl_manager_v2.py status
sudo /snap/bin/certbot renew --dry-run --run-deploy-hooks
```

After a successful renew, reload nginx in the web container (hook should do this):

```bash
docker compose exec web nginx -s reload
# or: docker compose restart web
```

## TLS monitoring

### 1) Local script (recommended on the VPS)

```bash
cd /home/ubuntu/cyberquest-365
chmod +x scripts/check-tls.sh
./scripts/check-tls.sh
# exit 0 = OK, 1 = WARNING (<21 days), 2 = CRITICAL (<7 days or HTTPS fail)
```

Cron (daily 08:15 Europe/Berlin ≈ 07:15 UTC — adjust as needed):

```bash
sudo tee /etc/cron.d/cyberquest-tls >/dev/null <<'EOF'
# CyberQuest 365 — TLS certificate + health check
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
15 7 * * * ubuntu /home/ubuntu/cyberquest-365/scripts/check-tls.sh >> /var/log/cyberquest-tls.log 2>&1
EOF
sudo chmod 644 /etc/cron.d/cyberquest-tls
```

Optional: mail on non-zero exit (requires `mail` / msmtp configured):

```bash
15 7 * * * ubuntu /home/ubuntu/cyberquest-365/scripts/check-tls.sh >> /var/log/cyberquest-tls.log 2>&1 || echo "TLS check failed on $(hostname)" | mail -s "[CQ365] TLS ALERT" you@example.com
```

### 2) Thresholds

| Days left | Level | Action |
|-----------|--------|--------|
| ≥ 21 | OK | none |
| < 21 | WARNING | run `certbot renew --dry-run`, verify timer |
| < 7 or HTTPS down | CRITICAL | `certbot renew` + reload nginx / check DNS |

### 3) External uptime (optional)

Point any uptime monitor (UptimeRobot, Better Stack, Healthchecks.io, …) at:

- `https://cyberquest365.horizons237.info/api/health` (expect HTTP 200 JSON)
- optional keyword monitor on certificate expiry via their SSL check feature

## Fresh setup (historical IP flow)

```bash
ARGS="--ip 92.6.127.144 --project /home/ubuntu/cyberquest-365 --container cyberquest-365-web-1"
sudo python3 vps_ssl_manager_v2.py install-packages
sudo python3 vps_ssl_manager_v2.py prepare   $ARGS
sudo python3 vps_ssl_manager_v2.py preflight $ARGS
sudo python3 vps_ssl_manager_v2.py issue --staging $ARGS
sudo python3 vps_ssl_manager_v2.py issue     $ARGS
sudo python3 vps_ssl_manager_v2.py deploy    $ARGS
sudo python3 vps_ssl_manager_v2.py install-hook $ARGS
sudo /snap/bin/certbot renew --dry-run --run-deploy-hooks
```

Prefer issuing for the **DNS name** `cyberquest365.horizons237.info` once DNS points at the VPS.
