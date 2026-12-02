#!/usr/bin/env bash
# Phase 1 smoke test for the SmartFlow intake webhook.
# Usage: ./test_intake.sh [test|prod]   (default: test; test URL needs "Listen for test event" in n8n UI)
set -u
MODE="${1:-test}"
BASE="http://localhost:5678"
if [ "$MODE" = "prod" ]; then URL="$BASE/webhook/smartflow-enquiry"; else URL="$BASE/webhook-test/smartflow-enquiry"; fi

post() {
  echo "--- $1"
  curl -s -w "\nHTTP %{http_code}\n" -X POST "$URL" -H 'Content-Type: application/json' -d "$2"
}

post "valid (expect 201)" '{"name":"Rahul Sharma","email":"rahul@example.com","phone":"+919876543210","company":"Example Solutions","service":"Website Development","message":"I need a business website."}'
post "missing name (expect 400)" '{"email":"a@b.co","service":"Consulting","message":"hi"}'
post "bad email (expect 400)" '{"name":"A","email":"not-an-email","service":"Consulting","message":"hi"}'
post "missing message (expect 400)" '{"name":"A","email":"a@b.co","service":"Consulting"}'
post "bad service (expect 400)" '{"name":"A","email":"a@b.co","service":"Nope","message":"hi"}'
post "bad phone (expect 400)" '{"name":"A","email":"a@b.co","phone":"abc","service":"Consulting","message":"hi"}'
post "empty object (expect 400)" '{}'
