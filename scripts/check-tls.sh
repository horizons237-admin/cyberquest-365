#!/usr/bin/env bash
# TLS health check for CyberQuest 365 production.
# Exit codes: 0 OK · 1 WARNING (<21d) · 2 CRITICAL (<7d or HTTPS/cert failure)
set -euo pipefail

HOST="${TLS_HOST:-cyberquest365.horizons237.info}"
WARN_DAYS="${TLS_WARN_DAYS:-21}"
CRIT_DAYS="${TLS_CRIT_DAYS:-7}"
HEALTH_URL="https://${HOST}/api/health"

log() { printf '%s %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"; }

# --- HTTPS / API ---
http_code="$(curl -sS -o /tmp/cq-tls-health.json -w '%{http_code}' --max-time 15 "$HEALTH_URL" || echo 000)"
if [[ "$http_code" != "200" ]]; then
  log "CRITICAL health HTTP $http_code for $HEALTH_URL"
  exit 2
fi

# --- Certificate ---
cert_pem="$(echo | openssl s_client -connect "${HOST}:443" -servername "$HOST" 2>/dev/null | openssl x509 2>/dev/null)" || true
if [[ -z "${cert_pem}" ]]; then
  log "CRITICAL cannot fetch certificate for $HOST"
  exit 2
fi

end_epoch="$(printf '%s\n' "$cert_pem" | openssl x509 -noout -enddate | sed 's/notAfter=//')"
end_ts="$(date -d "$end_epoch" +%s 2>/dev/null || date -j -f '%b %d %T %Y %Z' "$end_epoch" +%s)"
now_ts="$(date +%s)"
days_left=$(( (end_ts - now_ts) / 86400 ))

subject="$(printf '%s\n' "$cert_pem" | openssl x509 -noout -subject | sed 's/subject=//')"
issuer="$(printf '%s\n' "$cert_pem" | openssl x509 -noout -issuer | sed 's/issuer=//')"

if (( days_left < CRIT_DAYS )); then
  log "CRITICAL cert expires in ${days_left}d ($end_epoch) subject=$subject issuer=$issuer"
  exit 2
fi
if (( days_left < WARN_DAYS )); then
  log "WARNING cert expires in ${days_left}d ($end_epoch) subject=$subject issuer=$issuer"
  exit 1
fi

log "OK health=200 days_left=${days_left} expires=$end_epoch subject=$subject"
exit 0
