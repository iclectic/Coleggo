#!/usr/bin/env bash
# Facilitator smoke for Retry-After, rate-limit audits, and metrics snapshots.
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

echo "== ready =="
curl -sS "$BASE_URL/health/ready"; echo

LOGIN=$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"asha@northstar.example","password":"Password123!"}')
TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])' <<<"$LOGIN")

echo "== rate-limit snapshot (user + IP) =="
curl -sS "$BASE_URL/metrics/rate-limits" \
  -H "Authorization: Bearer $TOKEN" \
  | python3 -c '
import json,sys
body=json.load(sys.stdin)
limits=body.get("limits") or []
ip=body.get("ipLimits") or []
print("userPolicies=%s ipPolicies=%s" % (len(limits), len(ip)))
for row in limits[:3]:
    print("  user %s remaining=%s" % (row.get("key"), row.get("remaining")))
for row in ip[:3]:
    print("  ip %s remaining=%s" % (row.get("key"), row.get("remaining")))
'

echo "== trip account-export limit (5/min) =="
for i in 1 2 3 4 5 6; do
  HDR=$(mktemp)
  BODY=$(mktemp)
  CODE=$(curl -sS -o "$BODY" -D "$HDR" -w '%{http_code}' \
    "$BASE_URL/auth/export" \
    -H "Authorization: Bearer $TOKEN")
  RETRY=$(python3 -c '
import sys
text=open(sys.argv[1], encoding="utf-8", errors="replace").read().splitlines()
for line in text:
    if line.lower().startswith("retry-after:"):
        print(line.split(":",1)[1].strip()); break
else:
    print("")
' "$HDR")
  echo "attempt=$i status=$CODE retryAfter=${RETRY:-none}"
  if [[ "$CODE" == "429" ]]; then
    echo "body=$(cat "$BODY")"
    [[ -n "$RETRY" ]] || { echo "missing Retry-After header" >&2; exit 1; }
    rm -f "$HDR" "$BODY"
    break
  fi
  rm -f "$HDR" "$BODY"
  if [[ "$i" == "6" ]]; then
    echo "expected HTTP 429 on attempt 6" >&2
    exit 1
  fi
done

echo "== rate-limit snapshot after trip =="
curl -sS "$BASE_URL/metrics/rate-limits" \
  -H "Authorization: Bearer $TOKEN" \
  | python3 -c '
import json,sys
body=json.load(sys.stdin)
row=next((x for x in (body.get("limits") or []) if x.get("key")=="account-export"), None)
print(row if row else "account-export policy missing")
'

echo "== pilot rate-limits demo complete =="
