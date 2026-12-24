#!/usr/bin/env bash
# Redeploy API on the production VPS so Google mobile deep-link is live.
# Run from the repo root on the server:
#   bash scripts/redeploy-api.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> git pull"
git pull --ff-only origin main

echo "==> rebuild + restart api"
docker compose build api
docker compose up -d api

echo "==> smoke /api/auth/google/enabled"
sleep 3
curl -sf "https://cyberquest365.horizons237.info/api/auth/google/enabled" && echo || true

echo
echo "OK — mobile Google needs client=mobile → cyberquest://auth?token=…"
echo "Test on device: Continuer avec Google in the Android/iOS app."
