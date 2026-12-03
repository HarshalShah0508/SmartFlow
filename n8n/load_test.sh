#!/usr/bin/env bash
# Phase 3 load test: 100 sequential submissions (90 valid, 5 duplicate, 5 invalid).
# Rows are tagged company="LOADTEST" so they can be deleted from the sheet afterwards.
# Usage: EMAIL_BASE=you@gmail.com ./load_test.sh   (uses plus-addressing: you+loadN@gmail.com)
set -u
URL="${URL:-http://localhost:5678/webhook/smartflow-enquiry}"
BASE="${EMAIL_BASE:?set EMAIL_BASE, e.g. you@gmail.com}"
USER_PART="${BASE%@*}"; DOMAIN="${BASE#*@}"
OUT="$(mktemp)"
svc=("Website Development" "Digital Marketing" "Consulting" "Other")
post() { # label payload
  local s e code body
  s=$(python3 -c 'import time;print(time.time())')
  body=$(curl -s -o - -w '\n%{http_code}' --max-time 60 -X POST "$URL" -H 'Content-Type: application/json' -d "$2")
  e=$(python3 -c 'import time;print(time.time())')
  code="${body##*$'\n'}"; body="${body%$'\n'*}"
  echo "$1|$code|$(python3 -c "print(round($e-$s,2))")|$body" >> "$OUT"
}
for i in $(seq 1 "${COUNT:-90}"); do
  post valid "{\"name\":\"Load Tester $i\",\"email\":\"$USER_PART+${TAG:-load}$i@$DOMAIN\",\"phone\":\"+9198765$(printf %05d $i)\",\"company\":\"LOADTEST\",\"service\":\"${svc[$((i%4))]}\",\"message\":\"Load test ${TAG:-load} enquiry number $i\"}"
done
for i in 1 2 3 4 5; do
  post duplicate "{\"name\":\"Load Tester $i\",\"email\":\"$USER_PART+${TAG:-load}$i@$DOMAIN\",\"company\":\"LOADTEST\",\"service\":\"${svc[$((i%4))]}\",\"message\":\"LOAD  test ${TAG:-load}  ENQUIRY number $i\"}"
done
for i in 1 2 3 4 5; do
  post invalid "{\"name\":\"\",\"email\":\"bad-$i\",\"service\":\"Consulting\",\"message\":\"x\"}"
done
python3 - "$OUT" <<'PY'
import sys,collections,json,statistics
rows=[l.rstrip('\n').split('|',3) for l in open(sys.argv[1])]
by=collections.defaultdict(list)
for k,c,t,b in rows: by[(k,c)].append(float(t))
for (k,c),v in sorted(by.items()): print(f"{k:10} HTTP {c}: {len(v):3} reqs, avg {statistics.mean(v):.2f}s, max {max(v):.2f}s")
ids=[json.loads(b).get('lead_id') for k,c,t,b in rows if k=='valid' and c=='201']
print("valid 201 count:",len(ids),"unique lead_ids:",len(set(ids)))
allt=[float(t) for _,_,t,_ in rows]; print(f"overall avg {statistics.mean(allt):.2f}s max {max(allt):.2f}s")
PY
echo "raw: $OUT"
