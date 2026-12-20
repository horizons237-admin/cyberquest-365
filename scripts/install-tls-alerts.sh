#!/usr/bin/env bash
# Install daily TLS check + email alert cron for CyberQuest 365.
# Usage (on VPS):
#   export TLS_ALERT_TO=Desire2kaffo@gmail.com   # default if unset
#   sudo -E bash scripts/install-tls-alerts.sh
set -euo pipefail

REPO="${CQ365_REPO:-/home/ubuntu/cyberquest-365}"
USER_NAME="${CQ365_USER:-ubuntu}"
ALERT_TO="${TLS_ALERT_TO:-Desire2kaffo@gmail.com}"
HOST="${TLS_HOST:-cyberquest365.horizons237.info}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root: sudo -E bash $0" >&2
  exit 1
fi

if [[ ! -x "$REPO/scripts/check-tls.sh" ]]; then
  chmod +x "$REPO/scripts/check-tls.sh" || true
fi
if [[ ! -x "$REPO/scripts/check-tls.sh" ]]; then
  echo "Missing $REPO/scripts/check-tls.sh — git pull first" >&2
  exit 1
fi

if [[ -z "$ALERT_TO" ]]; then
  echo "Set TLS_ALERT_TO=you@example.com before running" >&2
  exit 1
fi

WRAPPER="/usr/local/bin/cyberquest-tls-check"
cat >"$WRAPPER" <<EOF
#!/usr/bin/env bash
export TLS_HOST="$HOST"
export TLS_ALERT_TO="$ALERT_TO"
export TLS_ALERT_FROM="${TLS_ALERT_FROM:-Desire2kaffo@gmail.com}"
export TLS_ALERT_ON="${TLS_ALERT_ON:-both}"
exec "$REPO/scripts/check-tls.sh" "\$@"
EOF
chmod 755 "$WRAPPER"

touch /var/log/cyberquest-tls.log
chown "$USER_NAME":"$USER_NAME" /var/log/cyberquest-tls.log || true

cat >/etc/cron.d/cyberquest-tls <<EOF
# CyberQuest 365 — TLS certificate + health check with email alert
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
15 7 * * * $USER_NAME $WRAPPER >> /var/log/cyberquest-tls.log 2>&1
EOF
chmod 644 /etc/cron.d/cyberquest-tls

echo "Installed:"
echo "  wrapper: $WRAPPER"
echo "  cron:    /etc/cron.d/cyberquest-tls (daily 07:15 UTC)"
echo "  alert:   $ALERT_TO"
echo
echo "Test now:"
echo "  sudo -u $USER_NAME $WRAPPER ; echo exit=\$?"
echo
echo "If mail is not configured yet (Gmail App Password):"
echo "  sudo apt-get install -y msmtp msmtp-mta mailutils"
echo "  sudo cp $REPO/scripts/msmtp.rc.example /etc/msmtprc"
echo "  sudo nano /etc/msmtprc   # set YOUR_GMAIL_APP_PASSWORD"
echo "  sudo chmod 600 /etc/msmtprc"
echo "  echo test | mail -s '[CQ365] mail test' $ALERT_TO"
