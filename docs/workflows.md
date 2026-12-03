# Workflow reference

Detailed notes per workflow version. Latest intake workflow is v4; v1 to v3 are kept as history.

### v1: `smartflow_first_workflow.json`

```
Manual Trigger → Edit Fields → Enquiry Validation
```

| Node | Type | Purpose |
|------|------|---------|
| Manual Trigger | `manualTrigger` | Run by hand from the UI |
| Edit Fields | `set` | Sets sample data: `name`, `email`, `message` |
| Enquiry Validation | `if` | Passes only if `name`, `email`, `message` all non-empty |

### v2: `smartflow_workflow_v2.json`

```
Manual Trigger → Edit Fields → Generate Enquiry ID → Enquiry Validation
```

Adds **Generate Enquiry ID** (`set`, keeps other fields):

- `enquiry_id`: `ENQ-` + random UUID v4
- `created_at`: current time, ISO format, `Asia/Kolkata`

Sample input:

```json
{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "message": "I need a website for my business."
}
```

### v3: `smartflow_workflow_v3.json` (PRD FR-01..03)

```
Webhook (POST /smartflow-enquiry) → Config → Validate and Normalize → Is Valid?
   valid   → Generate Lead ID → Respond 201 {success, lead_id}
   invalid → Respond 400 {success:false, errors[]}
```

- `Config` node holds business name, owner email, service categories, duplicate window, timezone. Edit there, no logic changes.
- Validation: name, email format, service in configured list, message required; phone format optional.
- Lead ID: `SF-YYYYMMDD-XXXXXX`. Sequential IDs (`SF-1001`) come with Sheets in phase 2.
- Test: publish workflow, then `n8n/test_intake.sh prod` (or `test` after clicking "Listen for test event").

### v4: `smartflow_workflow_v4.json` (PRD FR-04..07)

```
Webhook → Config → Validate → Is Valid? ─no→ 400
  yes → Get Existing Rows (Sheets) → Duplicate Check → Is Duplicate? ─yes→ 200 {duplicate:true}
    no → Append Enquiry (Sheets) → Prepare Emails → Respond 201
                                                  → Send Customer Email  (failure isolated)
                                                  → Send Owner Notification (failure isolated)
```

Setup before use (details in the main README):

1. Google Sheet with tab `Enquiries`, header row: `Lead ID, Name, Email, Phone, Company, Service, Message, Status, Source, Created At`.
2. n8n UI: create Google Sheets OAuth2 and Gmail OAuth2 credentials, attach to the 4 Google nodes.
3. Edit `Config`: `sheet_id`, `owner_email`, `business_name`, email subject/body templates (`{name} {lead_id} {service} {business_name}` tokens).
4. Unpublish v3 (same webhook path), publish v4.

Behaviour: duplicate = same email + same normalized message within `duplicate_window_minutes`. Lead ID = max existing `SF-n` + 1 (start `SF-1001`). Sheets nodes retry 3x, email nodes retry 2x then continue so a mail failure never loses a stored enquiry. Concurrent submissions could race on ID; fine for small volume, revisit with a database.

### Phase 3: reporting and error handling (PRD FR-08, FR-09)

**Daily Report** (`smartflow_daily_report.json`, id `SmFlDailyReport0`): `Daily Schedule` (default 20:00, edit the trigger node to change) or `Manual Run` → `Config` → `Get Enquiries` → `Build Report` → `Email Report`. Report covers today (timezone from `Config`): total, by status (New, Contacted, In Progress, Closed, Rejected), by service, plus all-time status counts. Empty sheet is handled. Report failures are not swallowed, so the error workflow catches them.

**Error Handler** (`smartflow_error_handler.json`, id `SmFlErrorHandler`): `Error Trigger` → `Config` → `Format Error` → `Notify Administrator` (email) + `Log Error to Sheet` (tab `Error Log`). Both outputs fail independently. Intake v4 and Daily Report point to it via workflow setting `errorWorkflow`. It must be **published** to fire.

Extra setup:

1. Add tab `Error Log` to the sheet, header row: `Time, Workflow, Node, Error, Execution ID`.
2. Import both files, attach Google Sheets and Gmail credentials to their nodes, set `owner_email` / `admin_email` in each `Config`.
3. Publish Error Handler, Daily Report, and Intake v4 (reimporting a workflow unpublishes it).

Verified: report counting logic with fake rows (period filter, blank rows, empty status buckets); live report run and email; forced failure in a throwaway workflow fired the handler, formatted the alert and ran both outputs. Load test (`n8n/load_test.sh`, 100 sequential submissions: 90 valid, 5 duplicate, 5 invalid): first run hit the Google Sheets quota (60 read requests/min/user, about 4 calls per enquiry, so roughly 15 enquiries/min is the ceiling). 5 of 90 valid returned 500. Fix: Sheets nodes in intake now retry 5 times, 5s apart. Re-run of 45 valid: 45 of 45 returned 201 with unique IDs, about 3.5s average. Test rows are tagged `company = LOADTEST`; delete them after. Usage: `TAG=runc COUNT=45 EMAIL_BASE=you@gmail.com n8n/load_test.sh` (use a new `TAG` each run or repeats count as duplicates).
Outage simulation (throwaway copies of intake, since removed): Gmail failing, enquiry stored, 201 returned, customer and owner email attempts both ran independently, each failure logged to `Error Log` (nodes `Log Customer Email Failure` / `Log Owner Email Failure`). Sheets failing: request returns 500 after retries, no row and no emails, Error Handler fires (admin email plus Error Log row).
