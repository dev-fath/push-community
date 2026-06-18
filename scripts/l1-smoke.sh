#!/usr/bin/env bash
# Design Ref: §8.2 — L1 API smoke (requires api-user on :3001, admin on :3000)
set -euo pipefail

API_USER="${API_USER:-http://localhost:3001/api/v1}"
ADMIN="${ADMIN:-http://localhost:3000/api/admin/v1}"

echo "== L1 smoke: push-community =="
echo "API_USER=$API_USER"

code=$(curl -s -o /tmp/pc-config.json -w "%{http_code}" "$API_USER/config")
echo "[1] GET /config -> $code"
test "$code" = "200"

code=$(curl -s -o /tmp/pc-posts.json -w "%{http_code}" "$API_USER/posts")
echo "[2] GET /posts -> $code"
test "$code" = "200"

terms=$(jq -r '.data.termsVersion // empty' /tmp/pc-config.json)
echo "    termsVersion=$terms"
test -n "$terms"

echo "L1 basic checks passed."
echo "Optional: set FIREBASE_TOKEN + POST_ID for authenticated scenarios."
