#!/usr/bin/env bash
# Facilitator smoke for overnight departure windows, journey generation and confirmation missed math.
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

echo "== reject zero-length departure window =="
curl -sS -o /tmp/coleggo-overnight-reject.json -w "%{http_code}" -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-overnight-reject' \
  -d '{"departureWindow":"07:00-07:00"}'; echo
python3 -c 'import json; print(json.load(open("/tmp/coleggo-overnight-reject.json")))'

echo "== set Friday overnight late-shift window =="
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-overnight-days' \
  -d '{"days":[5]}'; echo
curl -sS -X PATCH "$BASE_URL/circles/$CIRCLE" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-overnight-window' \
  -d '{"departureWindow":"22:00-06:00"}'; echo

echo "== generate journeys =="
curl -sS -X POST "$BASE_URL/jobs/generate-journeys" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== advance confirmation windows =="
curl -sS -X POST "$BASE_URL/jobs/advance-confirmation-windows" \
  -H "Authorization: Bearer $TOKEN"; echo

echo "== list circle journeys =="
curl -sS "$BASE_URL/circles/$CIRCLE" -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import json,sys; c=json.load(sys.stdin)["circle"]; print({"departureWindow":c.get("departureWindow"),"days":c.get("days"),"journeys":[{"id":j.get("id"),"scheduledFor":j.get("scheduledFor"),"state":j.get("state")} for j in c.get("journeys",[])][:5]})'

echo "== pilot overnight demo complete =="
