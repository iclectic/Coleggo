#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

echo "== ready =="
curl -sS "$BASE_URL/health/ready"; echo

LOGIN=$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"asha@northstar.example","password":"Password123!"}')
TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])' <<<"$LOGIN")
CIRCLE=$(curl -sS "$BASE_URL/circles" -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["circles"][0]["id"])')

echo "== patch meeting point + cost-share =="
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-harden-patch' \
  -d '{"meetingPointLabel":"Solihull station forecourt (public)","costShareAgreement":"Optional fuel share between colleagues","costShareAmountPence":300}'; echo

echo "== incident =="
curl -sS -X POST "$BASE_URL/incidents" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-harden-incident' \
  -d "{\"circleId\":\"$CIRCLE\",\"category\":\"reliability\",\"summary\":\"Demo incident for facilitator tooling checks.\"}"; echo

echo "== validation session =="
curl -sS -X POST "$BASE_URL/validation/sessions" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"participantAlias":"P-demo","taskOutcomes":{"privacy":"completed"},"observations":"Seed-only demo"}'; echo

echo "== efficiency =="
curl -sS "$BASE_URL/metrics/efficiency" -H "Authorization: Bearer $TOKEN"; echo
echo "== requests/mine =="
curl -sS "$BASE_URL/requests/mine" -H "Authorization: Bearer $TOKEN"; echo
echo "== pilot hardening demo complete =="
