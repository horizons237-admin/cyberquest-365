#!/usr/bin/env bash
# TLS health check for CyberQuest 365 production.
# Exit codes: 0 OK · 1 WARNING (<21d) · 2 CRITICAL (<7d or HTTPS/cert failure)
#
# Email alert (optional):
#   TLS_ALERT_TO=you@example.com
#   TLS_ALERT_FROM=noreply@horizons237.info   # optional
#   TLS_ALERT_ON=critical|warning|both        # default: both
# Uses `mail` or `msmtp` if available.
set -euo pipefail

HOST="${TLS_HOST:-cyberquest365.horizons237.info}"
WARN_DAYS="${TLS_WARN_DAYS:-21}"
CRIT_DAYS="${TLS_CRIT_DAYS:-7}"
HEALTH_URL="https://${HOST}/api/health"
ALERT_TO="${TLS_ALERT_TO:-}"
ALERT_FROM="${TLS_ALERT_FROM:-noreply@${HOST}}"
ALERT_ON="${TLS_ALERT_ON:-both}"   # critical | warning | both

STATUS=0
LEVEL="OK"
MESSAGE=""

log() { printf '%s %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"; }

send_alert() {
  local subject="$1"
  local body="$2"
  [[ -z "$ALERT_TO" ]] && return 0

  if command -v mail >/dev/null 2>&1; then
    printf '%s\n' "$body" | mail -s "$subject" -r "$ALERT_FROM" "$ALERT_TO" && return 0
  fi
  if command -v msmtp >/dev/null 2>&1; then
    {
      echo "From: $ALERT_FROM"
      echo "To: $ALERT_TO"
      echo "Subject: $subject"
      echo "Content-Type: text/plain; charset=UTF-8"
      echo
      printf '%s\n' "$body"
    } | msmtp --read-recipients --read-envelope-from && return 0
  fi
  if command -v sendmail >/dev/null 2>&1; then
    {
      echo "From: $ALERT_FROM"
      echo "To: $ALERT_TO"
      echo "Subject: $subject"
      echo
      printf '%s\n' "$body"
    } | sendmail -t && return 0
  fi

  log "WARN alert not sent (no mail/msmtp/sendmail); install msmtp or mailutils"
  return 0
}

maybe_alert() {
  local level="$1"
  local subject="$2"
  local body="$3"
  case "$ALERT_ON" in
    critical) [[ "$level" == "CRITICAL" ]] || return 0 ;;
    warning)  [[ "$level" == "WARNING" || "$level" == "CRITICAL" ]] || return 0 ;;
    both|*)   [[ "$level" == "WARNING" || "$level" == "CRITICAL" ]] || return 0 ;;
  esac
  send_alert "$subject" "$body"
}

# --- HTTPS / API ---
http_code="$(curl -sS -o /tmp/cq-tls-health.json -w '%{http_code}' --max-time 15 "$HEALTH_URL" || echo 000)"
if [[ "$http_code" != "200" ]]; then
  LEVEL="CRITICAL"
  MESSAGE="health HTTP $http_code for $HEALTH_URL"
  log "CRITICAL $MESSAGE"
  maybe_alert CRITICAL "[CQ365] TLS CRITICAL — $HOST" \
    "Host: $HOST
Level: CRITICAL
Issue: $MESSAGE
Time (UTC): $(date -u +'%Y-%m-%dT%H:%M:%SZ')
Action: check nginx/web container, DNS, and certbot."
  exit 2
fi

# --- Certificate ---
cert_pem="$(echo | openssl s_client -connect "${HOST}:443" -servername "$HOST" 2>/dev/null | openssl x509 2>/dev/null)" || true
if [[ -z "${cert_pem}" ]]; then
  LEVEL="CRITICAL"
  MESSAGE="cannot fetch certificate for $HOST"
  log "CRITICAL $MESSAGE"
  maybe_alert CRITICAL "[CQ365] TLS CRITICAL — $HOST" \
    "Host: $HOST
Level: CRITICAL
Issue: $MESSAGE
Time (UTC): $(date -u +'%Y-%m-%dT%H:%M:%SZ')
Action: openssl s_client -connect ${HOST}:443 -servername $HOST"
  exit 2
fi

end_epoch="$(printf '%s\n' "$cert_pem" | openssl x509 -noout -enddate | sed 's/notAfter=//')"
end_ts="$(date -d "$end_epoch" +%s 2>/dev/null || date -j -f '%b %d %T %Y %Z' "$end_epoch" +%s)"
now_ts="$(date +%s)"
days_left=$(( (end_ts - now_ts) / 86400 ))

subject="$(printf '%s\n' "$cert_pem" | openssl x509 -noout -subject | sed 's/subject=//')"
issuer="$(printf '%s\n' "$cert_pem" | openssl x509 -noout -issuer | sed 's/issuer=//')"

if (( days_left < CRIT_DAYS )); then
  LEVEL="CRITICAL"
  MESSAGE="cert expires in ${days_left}d ($end_epoch)"
  log "CRITICAL $MESSAGE subject=$subject issuer=$issuer"
  maybe_alert CRITICAL "[CQ365] TLS CRITICAL — cert ${days_left}d left — $HOST" \
    "Host: $HOST
Level: CRITICAL
Days left: $days_left
Expires: $end_epoch
Subject: $subject
Issuer: $issuer
Time (UTC): $(date -u +'%Y-%m-%dT%H:%M:%SZ')
Action: sudo certbot renew && docker compose exec web nginx -s reload"
  exit 2
fi

if (( days_left < WARN_DAYS )); then
  LEVEL="WARNING"
  MESSAGE="cert expires in ${days_left}d ($end_epoch)"
  log "WARNING $MESSAGE subject=$subject issuer=$issuer"
  maybe_alert WARNING "[CQ365] TLS WARNING — cert ${days_left}d left — $HOST" \
    "Host: $HOST
Level: WARNING
Days left: $days_left
Expires: $end_epoch
Subject: $subject
Issuer: $issuer
Time (UTC): $(date -u +'%Y-%m-%dT%H:%M:%SZ')
Action: sudo certbot renew --dry-run ; verify certbot timer"
  exit 1
fi

log "OK health=200 days_left=${days_left} expires=$end_epoch subject=$subject"
exit 0
