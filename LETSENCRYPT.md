# Let's Encrypt — CyberQuest 365 (`92.6.127.144`)

## Prerequisites
- SSH root/sudo on the VPS
- A **domain name** with A/AAAA pointing to `92.6.127.144`
  (classic public LE is domain-based; IP-only is limited)
- Nginx on 80/443 (already detected on this host)

## Install certbot

```bash
sudo apt update
sudo apt install -y certbot python3-certbot-nginx
```

## Issue certificate

```bash
# Replace with your domain
sudo certbot --nginx -d cq365.example.com \
  --agree-tos -m admin@example.com --redirect -n
```

## IP-only options
1. Use a domain (recommended) or `sslip.io` / `nip.io` if it resolves
2. Keep the current self-signed cert (browser warning)
3. Cloudflare origin certificate if DNS is on Cloudflare

Example sslip (only if DNS works):

```bash
sudo certbot --nginx -d 92-6-127-144.sslip.io \
  --agree-tos -m ops@example.com --redirect -n
```

## Renew
```bash
sudo certbot renew --dry-run
```

## After success
- Set `COOKIE_SECURE=true` and `CORS_ORIGIN=https://<domain>` in `.env`
- Restart API

## Note
This environment has **no SSH key** for `92.6.127.144` (publickey denied).
Run the commands on the server yourself.
