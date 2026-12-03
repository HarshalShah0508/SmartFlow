# SmartFlow

Business workflow automation for small businesses. A customer fills in an enquiry form, SmartFlow validates it, stores it in Google Sheets, emails the customer a confirmation, notifies the owner, and sends a daily report. Built per `SmartFlow_PRD.pdf`.

```
React form -> n8n webhook -> validate -> duplicate check -> Google Sheets
                                                          -> customer email (Gmail)
                                                          -> owner notification (Gmail)
Daily schedule -> read Sheets -> report email
Any failure   -> error workflow -> admin email + Error Log sheet
```

Architecture, flows and scaling notes: [docs/architecture.md](docs/architecture.md). Per-workflow reference: [docs/workflows.md](docs/workflows.md).

## Status

| Phase | Scope | State |
|-------|-------|-------|
| 1 | Webhook intake, validation, IDs | Done |
| 2 | Sheets, Gmail, duplicate detection | Done, tested live |
| 3 | Daily report, error handling, retries, load and outage tests | Done, tested live |
| 4 | React form, Docker, docs | Form, Docker and docs done. Demo video still to record |

## Repo layout

```
frontend/                      React enquiry form (Vite), Dockerfile, unit tests
n8n/
  compose.yaml                 Docker Compose: n8n + frontend
  .env.example                 Business settings template (copy to n8n/.env)
  smartflow_workflow_v4.json   Intake workflow (latest)
  smartflow_daily_report.json  Daily report workflow
  smartflow_error_handler.json Error workflow
  smartflow_*_v1..v3, *.backup Earlier versions (history)
  test_intake.sh               curl smoke tests
  load_test.sh                 100-submission load test
docs/                          Architecture and workflow reference
SmartFlow_PRD.pdf              Requirements
```

## Quick start

Requires Docker.

```bash
cd n8n
docker compose up -d --build
```

| Service | URL |
|---------|-----|
| n8n | http://localhost:5678 |
| Enquiry form | http://localhost:5173 |

Both bind to `127.0.0.1` only. n8n data lives in the named volume `n8n_data`. Stop with `docker compose down` (volume kept).

Without Docker for the form: `cd frontend && npm install && npm run dev`.

## One-time setup

1. **Settings file.** `cp n8n/.env.example n8n/.env` and set `SMARTFLOW_SHEET_ID` and `SMARTFLOW_OWNER_EMAIL` (both required). Optional: business name, timezone, service categories, duplicate window, rate limits, tab names. These feed the `Config` node of all three workflows, so each value is set once. `docker compose up` refuses to start without the two required ones.
2. **Google Sheet.** Three tabs with exact names and header rows in A1:
   - `Enquiries`: `Lead ID, Name, Email, Phone, Company, Service, Message, Status, Source, Created At`
   - `Error Log`: `Time, Workflow, Node, Error, Execution ID`
   - `Rejected`: `Time, Email, Reasons` (invalid submissions, used by the daily report; if missing, the report shows 0 rejected and everything else still works)
3. **Google OAuth.** Google Cloud project, enable Gmail API and Google Sheets API, OAuth client (Web application) with redirect `http://localhost:5678/rest/oauth2-credential/callback`, your account as a test user.
4. **n8n credentials.** In n8n create "Google Sheets OAuth2 API" and "Gmail OAuth2 API" credentials with that client and sign in.
5. **Import workflows.** Workflows, Import from file: `smartflow_workflow_v4.json`, `smartflow_daily_report.json`, `smartflow_error_handler.json`. Attach the credentials to every Google Sheets and Gmail node.
6. **Email templates** (customer subject and body, owner subject) are in the intake `Config` node. Daily report time is set on the `Daily Schedule` node (default 20:00). The workflow timezone setting (used by the schedule) is `Asia/Kolkata`, change it in each workflow's settings if you change `SMARTFLOW_TIMEZONE`.
7. **Publish** the error handler, the daily report and the intake workflow. The error handler must be published to fire. Re-importing a workflow unpublishes it. After publishing from the CLI, restart the container.

Credentials stay in n8n's encrypted credential store. They are never in the workflow files or the frontend.

Timestamps shown to people (sheet `Created At`, emails, `Error Log`, report) use the format `03 Dec 2026, 11:45 AM` in the `Config` timezone. They are written to the sheet as plain text (RAW), so Google Sheets does not reformat them. Do not retype or reformat the `Created At` column, since duplicate detection and the daily report read it back. Older ISO timestamps still work.

## Form configuration

Copy `frontend/.env.example` to `frontend/.env` (or set the variables in the compose environment):

| Variable | Purpose |
|----------|---------|
| `VITE_WEBHOOK_URL` | Production webhook URL of the intake workflow |
| `VITE_BUSINESS_NAME` | Page heading |
| `VITE_SERVICE_CATEGORIES` | Dropdown options, must match `service_categories` in n8n `Config` exactly |

## API

`POST /webhook/smartflow-enquiry`, JSON body: `name`, `email`, `service`, `message` required; `phone`, `company`, `source` optional.

| Status | Body | Meaning |
|--------|------|---------|
| 201 | `{success:true, lead_id}` | Stored |
| 200 | `{success:true, duplicate:true, lead_id}` | Same email and message inside the duplicate window, nothing stored |
| 400 | `{success:false, errors:[...]}` | Validation failed |
| 429 | `{success:false, errors:[...]}` | Rate limited, try again in a few minutes |
| 500 | `{message:"Error in workflow"}` | Internal failure after retries, admin alerted |

## Testing

```bash
cd frontend && npm test                 # validation + API client unit tests
cd n8n && ./test_intake.sh prod         # webhook smoke tests (writes 1 row + sends 2 emails on the valid case)
TAG=run1 COUNT=45 EMAIL_BASE=you@gmail.com ./load_test.sh
```

Test data: load test rows have `company = LOADTEST`, test script rows use example addresses. Delete test rows from the sheet afterwards, since they affect lead ID numbering. Use a new `TAG` per load test run, otherwise repeats are flagged as duplicates.

Results so far:
- 5 duplicate and 5 invalid submissions behave correctly under load.
- Google Sheets allows 60 read requests per minute per user and each enquiry uses about 4, so the ceiling is roughly 15 enquiries per minute. A first run at that rate gave 5 of 90 failures. With 5 retries 5s apart, 45 of 45 succeeded, about 3.5s average.
- Gmail down: enquiry still stored, customer gets 201, failures logged to `Error Log`.
- Sheets down: 500, no row, no emails, admin alerted.

## Security notes

- **CORS** is limited to `http://localhost:5173` in the intake `Webhook` node (option `Allowed Origins`). Change it to your site's address before deploying. This only stops other websites from calling the webhook from a browser. It does not stop scripts or curl.
- **Rate limiting** (n8n has none built in, so it is a Code node using workflow static data): per caller (`x-forwarded-for` if a reverse proxy sets it, otherwise all callers share one counter), per email address, and default limits 30 and 5 requests per 10 minutes. Over the limit returns 429. It is best-effort: n8n saves the counters only when an execution finishes, so a burst faster than a few seconds can slip past. For real flood protection put the webhook behind a reverse proxy or Cloudflare.
- The form also has a hidden honeypot field for simple bots.
- No credentials or personal values are in the repo. They live in n8n's credential store and `n8n/.env` (gitignored).

## Known limitations

- Lead IDs are max existing plus 1, so two simultaneous submissions could collide. Fine for small volume.
- Google Sheets is the datastore and is quota limited (see above). Migrating to PostgreSQL is the planned path.
- Rate limiting is best-effort (see Security notes).
- Every invalid submission is written to the `Rejected` tab, so a flood of junk costs Google Sheets write quota. The rate limiter is the guard against this.
- Validation is JavaScript, not Python as the PRD suggests. Python can be added in a Code node where it helps.
- Google OAuth apps in "Testing" status expire their tokens after 7 days, reconnect in n8n when that happens.
- Demo video is not recorded yet.
