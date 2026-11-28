#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

echo "== health =="
curl -sS "$BASE_URL/health"; echo

echo "== login asha =="
LOGIN=$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"asha@northstar.example","password":"Password123!"}')
TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])' <<<"$LOGIN")

echo "== register mock push device =="
curl -sS -X POST "$BASE_URL/push/devices" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"token":"demo-mock-token-asha","platform":"mock"}'; echo

echo "== oidc start (may 404 if OIDC_ENABLED is false) =="
curl -sS "$BASE_URL/auth/oidc/start" || true
echo

echo "== push deliveries =="
curl -sS "$BASE_URL/push/deliveries" -H "Authorization: Bearer $TOKEN"; echo
echo "== pilot connectivity demo complete =="
