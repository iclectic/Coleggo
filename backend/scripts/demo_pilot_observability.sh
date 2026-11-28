#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

echo "== ready =="
curl -sS "$BASE_URL/health/ready"; echo

LOGIN=$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"asha@northstar.example","password":"Password123!"}')
TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])' <<<"$LOGIN")

echo "== crash report (attested) =="
curl -sS -X POST "$BASE_URL/telemetry/events" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'X-Coleggo-Attestation: mock-ok' \
  -d '{"kind":"crash","message":"Demo crash for pilot observability","platform":"demo","appVersion":"0.1.0"}'; echo

echo "== traces =="
curl -sS "$BASE_URL/telemetry/traces?limit=5" -H "Authorization: Bearer $TOKEN"; echo

echo "== slo error budget =="
curl -sS "$BASE_URL/metrics/slo" -H "Authorization: Bearer $TOKEN"; echo
echo "== pilot observability demo complete =="
