#!/bin/sh
# Design Ref: §2.6 — copy flavor-specific GoogleService-Info.plist into Runner bundle
set -e

FLAVOR="prod"
case "$CONFIGURATION" in
  *-dev|Debug-dev|Release-dev|Profile-dev)
    FLAVOR="dev"
    ;;
  *-prod|Debug-prod|Release-prod|Profile-prod)
    FLAVOR="prod"
    ;;
esac

SRC="${PROJECT_DIR}/Runner/Firebase/${FLAVOR}/GoogleService-Info.plist"
DEST="${PROJECT_DIR}/Runner/GoogleService-Info.plist"

if [ ! -f "$SRC" ]; then
  echo "warning: Missing Firebase iOS config: $SRC"
  echo "Run: pnpm flutterfire:configure (after firebase login --reauth)"
  exit 0
fi

cp "$SRC" "$DEST"
echo "Copied GoogleService-Info.plist for flavor: ${FLAVOR}"
