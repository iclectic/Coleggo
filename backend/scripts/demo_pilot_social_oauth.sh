#!/usr/bin/env bash
# Facilitator smoke for consumer social OAuth: register, last-method guard,
# set-password, unlink, and lightweight email bootstrap.
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"

echo "== ready =="
curl -sS "$BASE_URL/health/ready"; echo

echo "== social OAuth status =="
curl -sS "$BASE_URL/auth/oauth/status" | python3 -c 'import json,sys; print(json.load(sys.stdin))'

WORKSITE=$(curl -sS "$BASE_URL/workplaces" \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["workplaces"][0]["worksites"][0]["id"])')

echo "== mock Google register (unverified workplace) =="
START=$(curl -sS "$BASE_URL/auth/oauth/google/start")
CODE=$(python3 -c 'import json,sys,urllib.parse; u=json.load(sys.stdin)["authorizeUrl"]; print(urllib.parse.parse_qs(urllib.parse.urlparse(u if u.startswith("http") else "http://x"+u).query)["code"][0])' <<<"$START")
CREATED=$(curl -sS -o /tmp/coleggo-social-created.json -w "%{http_code}" -X POST "$BASE_URL/auth/oauth/google/callback" \
  -H 'Content-Type: application/json' \
  -d "{\"code\":\"$CODE\",\"worksiteId\":\"$WORKSITE\"}")
echo "$CREATED"
python3 -c 'import json; b=json.load(open("/tmp/coleggo-social-created.json")); print({"verified":b["user"]["profile"]["workplaceVerified"],"provider":b["user"]["identities"][0]["provider"],"email":b["user"]["email"]})'
TOKEN=$(python3 -c 'import json; print(json.load(open("/tmp/coleggo-social-created.json"))["accessToken"])')
EMAIL=$(python3 -c 'import json; print(json.load(open("/tmp/coleggo-social-created.json"))["user"]["email"])')

echo "== refuse unlinking the only sign-in method =="
curl -sS -o /tmp/coleggo-social-unlink.json -w "%{http_code}" -X DELETE "$BASE_URL/auth/oauth/google/link" \
  -H "Authorization: Bearer $TOKEN"; echo
python3 -c 'import json; print(json.load(open("/tmp/coleggo-social-unlink.json")))'

echo "== set password for social-only account =="
curl -sS -X POST "$BASE_URL/auth/set-password" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"password":"Password123!"}'; echo

echo "== unlink Google after password is set =="
curl -sS -X DELETE "$BASE_URL/auth/oauth/google/link" \
  -H "Authorization: Bearer $TOKEN"; echo
curl -sS "$BASE_URL/auth/oauth/identities" -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin))'

echo "== sign in again with email password =="
curl -sS -X POST "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"Password123!\"}" \
  | python3 -c 'import json,sys; b=json.load(sys.stdin); print({"email":b["user"]["email"],"hasToken":bool(b.get("accessToken"))})'

echo "== lightweight email account =="
BOOT_EMAIL="demo.social.$(date +%s)@example.com"
BOOTSTRAP=$(curl -sS -X POST "$BASE_URL/auth/register-account" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$BOOT_EMAIL\",\"password\":\"Password123!\",\"firstName\":\"Demo\",\"worksiteId\":\"$WORKSITE\"}")
python3 -c 'import json,sys; b=json.load(sys.stdin); print({"email":b["user"]["email"],"verified":b["user"]["profile"]["workplaceVerified"]})' <<<"$BOOTSTRAP"

echo "== pilot social OAuth demo complete =="
