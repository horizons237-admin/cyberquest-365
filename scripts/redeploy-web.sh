#!/usr/bin/env bash
# Rebuild and restart the web (nginx + SPA) container.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> git pull"
git pull --ff-only origin main

echo "==> rebuild web"
docker compose build web
docker compose up -d web

echo "==> smoke"
sleep 2
curl -sfI "https://cyberquest365.horizons237.info/" | head -5 || true
curl -sfI "https://cyberquest365.horizons237.info/certificate" | head -5 || true
echo "==> done — check /certificate for SPECIMEN preview when logged in"
