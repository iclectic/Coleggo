#!/usr/bin/env bash
# Facilitator smoke for organiser Circle ops shipped after attendance summary.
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
PASSENGER=$(curl -sS "$BASE_URL/circles/$CIRCLE" -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import json,sys; c=json.load(sys.stdin)["circle"]; print(next(m["id"] for m in c["members"] if m.get("role") not in ("organiser","driver","primaryDriver")))')

echo "== adjust seats =="
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-seats' \
  -d '{"seats":4}'; echo

echo "== commuting days (incl weekend overnight start day) =="
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-days' \
  -d '{"days":[1,2,3,4,5]}'; echo

echo "== departure window (overnight late shift) =="
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-window' \
  -d '{"departureWindow":"22:00-06:00"}'; echo

echo "== generate journeys (honours overnight window end) =="
curl -sS -X POST "$BASE_URL/jobs/generate-journeys" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== advance confirmation windows =="
curl -sS -X POST "$BASE_URL/jobs/advance-confirmation-windows" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== public meeting point =="
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-meeting-point' \
  -d '{"meetingPointLabel":"Solihull station forecourt (public)"}'; echo

echo "== cost-share suggestion (long band) =="
curl -sS "$BASE_URL/circles/$CIRCLE/cost-share-suggestion?band=long" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== apply cost-share (long) =="
curl -sS -X POST "$BASE_URL/circles/$CIRCLE/cost-share/apply" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-cost-share-long' \
  -d '{"corridorBand":"long"}'; echo

echo "== clear cost-share =="
curl -sS -X POST "$BASE_URL/circles/$CIRCLE/cost-share/apply" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-cost-share-clear' \
  -d '{"clear":true}'; echo

echo "== nominate backup =="
curl -sS -X POST "$BASE_URL/circles/$CIRCLE/backup-driver" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-org-backup' \
  -d "{\"profileId\":\"$PASSENGER\"}"; echo

echo "== attendance summary =="
curl -sS "$BASE_URL/circles/$CIRCLE/attendance-summary" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== efficiency markdown export =="
curl -sS "$BASE_URL/metrics/efficiency/export?format=markdown" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== mock attestation policy =="
curl -sS "$BASE_URL/telemetry/attestation" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== quiet hours preferences =="
curl -sS -X PATCH "$BASE_URL/auth/preferences" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"quietHoursStart":1320,"quietHoursEnd":420}'; echo

echo "== rate-limit remaining =="
curl -sS "$BASE_URL/metrics/rate-limits" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== pilot organiser ops demo complete =="
