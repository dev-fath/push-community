#!/usr/bin/env bash
# Design Ref: §2.6 — FlutterFire dev/prod flavor configuration
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="$ROOT/app"
FLUTTERFIRE="${FLUTTERFIRE:-$HOME/.pub-cache/bin/flutterfire}"

if [[ ! -x "$FLUTTERFIRE" ]]; then
  echo "Installing flutterfire_cli..."
  dart pub global activate flutterfire_cli
fi

echo "Checking Firebase authentication..."
if ! firebase projects:list >/dev/null 2>&1; then
  cat <<'EOF'

Firebase CLI authentication expired or missing.

Run in your terminal (interactive browser login required):
  firebase login --reauth

Optional CI token:
  firebase login:ci
  export FIREBASE_TOKEN="<token>"

Then re-run:
  pnpm flutterfire:configure

EOF
  exit 1
fi

cd "$APP_DIR"

DEV_PROJECT="${FIREBASE_DEV_PROJECT:-push-community-dev}"
PROD_PROJECT="${FIREBASE_PROD_PROJECT:-push-community-prod}"

echo "== Configure DEV ($DEV_PROJECT) =="
"$FLUTTERFIRE" configure \
  --project="$DEV_PROJECT" \
  --out=lib/firebase_options_dev.dart \
  --platforms=android,ios \
  --android-package-name=com.pushcommunity.app.dev \
  --ios-bundle-id=com.pushcommunity.app.dev \
  --android-out=android/app/src/dev/google-services.json \
  --ios-out=ios/Runner/Firebase/dev/GoogleService-Info.plist \
  --ios-target=Runner \
  --yes \
  --overwrite-firebase-options \
  ${FIREBASE_TOKEN:+--token="$FIREBASE_TOKEN"}

echo "== Configure PROD ($PROD_PROJECT) =="
"$FLUTTERFIRE" configure \
  --project="$PROD_PROJECT" \
  --out=lib/firebase_options_prod.dart \
  --platforms=android,ios \
  --android-package-name=com.pushcommunity.app \
  --ios-bundle-id=com.pushcommunity.app \
  --android-out=android/app/src/prod/google-services.json \
  --ios-out=ios/Runner/Firebase/prod/GoogleService-Info.plist \
  --ios-target=Runner \
  --yes \
  --overwrite-firebase-options \
  ${FIREBASE_TOKEN:+--token="$FIREBASE_TOKEN"}

echo ""
echo "Done. Verify files:"
echo "  ios/Runner/Firebase/dev/GoogleService-Info.plist"
echo "  ios/Runner/Firebase/prod/GoogleService-Info.plist"
echo "  android/app/src/dev/google-services.json"
echo "  android/app/src/prod/google-services.json"
echo "  lib/firebase_options_dev.dart"
echo "  lib/firebase_options_prod.dart"
