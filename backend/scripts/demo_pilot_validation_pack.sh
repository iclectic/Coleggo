#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

LOGIN=$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"asha@northstar.example","password":"Password123!"}')
TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])' <<<"$LOGIN")

echo "== checklist =="
curl -sS "$BASE_URL/validation/checklist" -H "Authorization: Bearer $TOKEN"; echo

echo "== session =="
curl -sS -X POST "$BASE_URL/validation/sessions" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"participantAlias":"P-demo","device":"demo","taskOutcomes":{"privacy":"completed","setup":"completed","match":"completed","join":"completed","journey":"completed","dataControl":"completed","safetyLimits":"completed"},"severity":"low"}'; echo

echo "== summary =="
curl -sS "$BASE_URL/validation/summary" -H "Authorization: Bearer $TOKEN"; echo

echo "== export =="
curl -sS "$BASE_URL/validation/export?format=markdown" -H "Authorization: Bearer $TOKEN"; echo
echo "== pilot validation pack demo complete =="
