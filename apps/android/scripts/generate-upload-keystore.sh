#!/usr/bin/env bash
# Generate a Play upload keystore for CyberQuest 365 (never commit the .jks / .keystore).
set -euo pipefail

OUT_DIR="${1:-$HOME/.android/cyberquest365}"
KEYSTORE="$OUT_DIR/cq-upload.keystore"
ALIAS="${CQ_UPLOAD_KEY_ALIAS:-cq-upload}"
VALIDITY_DAYS="${CQ_KEY_VALIDITY_DAYS:-10000}"

mkdir -p "$OUT_DIR"

if [[ -f "$KEYSTORE" ]]; then
  echo "Keystore already exists: $KEYSTORE"
  echo "Remove it explicitly if you intend to rotate the upload key."
  exit 1
fi

echo "Creating upload keystore at $KEYSTORE"
keytool -genkeypair \
  -v \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity "$VALIDITY_DAYS" \
  -storetype PKCS12 \
  -dname "CN=CyberQuest 365 Upload, OU=Mobile, O=Horizons237, L=Unknown, ST=Unknown, C=CM"

echo
echo "Done. Configure local.properties or CI secrets (do not commit secrets):"
echo "  CQ_UPLOAD_STORE_FILE=$KEYSTORE"
echo "  CQ_UPLOAD_KEY_ALIAS=$ALIAS"
echo "  CQ_UPLOAD_STORE_PASSWORD=<store password you entered>"
echo "  CQ_UPLOAD_KEY_PASSWORD=<key password you entered>"
echo
echo "Build signed AAB:"
echo "  cd apps/android && ./gradlew :app:bundleProdRelease"
echo
echo "Export certificate for Play Console (App signing → upload key certificate):"
echo "  keytool -export -rfc -keystore \"$KEYSTORE\" -alias \"$ALIAS\" -file \"$OUT_DIR/cq-upload_cert.pem\""
