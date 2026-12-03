# SmartFlow architecture

## Components

| Component | Role |
|-----------|------|
| React form (`frontend/`) | Collects and pre-validates enquiries, posts JSON to the webhook, shows success, duplicate, validation and failure states. Blocks repeat submits while sending, 20s timeout, honeypot field against bots. |
| n8n (`n8n/`) | Orchestration: webhook, validation, duplicate detection, Sheets and Gmail integration, reporting, error handling. |
| Google Sheets | Datastore. Tab `Enquiries` for records, tab `Error Log` for failures. |
| Gmail | Customer confirmation, owner notification, daily report, admin alerts. |
| Docker Compose | Runs n8n and the form locally. |

The form knows only the webhook URL and the JSON contract in the README. It has no access to credentials or workflow internals.

## Enquiry flow (`smartflow_workflow_v4.json`)

```mermaid
flowchart TD
  F[React form] -->|POST JSON| W[Webhook]
  W --> C[Config from n8n/.env]
  C --> RL[Rate Limit]
  RL --> OK{Allowed?}
  OK -- no --> R429[Respond 429]
  OK -- yes --> V[Validate and Normalize]
  V --> I{Valid?}
  I -- no --> R400[Respond 400 + errors]
  R400 --> LR[Log to Rejected tab]
  I -- yes --> G[Get Existing Rows - Sheets]
  G --> D[Duplicate Check + next lead ID]
  D --> Q{Duplicate?}
  Q -- yes --> R200[Respond 200 duplicate]
  Q -- no --> A[Append Enquiry - Sheets]
  A --> P[Prepare Emails]
  P --> R201[Respond 201 + lead_id]
  P --> CE[Send Customer Email]
  P --> OE[Send Owner Notification]
  CE -- failure --> L1[Log to Error Log]
  OE -- failure --> L2[Log to Error Log]
```

Design points:
- The response is sent right after the row is stored. Email problems never change the outcome for the customer or remove a stored enquiry.
- The two emails are independent. One failing does not stop the other.
- Sheets calls retry 5 times, 5s apart, to ride out Google's per-minute quota. If still failing, the execution fails and the error workflow takes over.
- Duplicate detection: same email and same normalized message (lowercase, collapsed whitespace) inside `duplicate_window_minutes`. The same customer can still send a different enquiry.

## Daily report (`smartflow_daily_report.json`)

```mermaid
flowchart LR
  S[Daily Schedule 20:00] --> C[Config] --> G[Get Enquiries] --> B[Build Report] --> E[Email Report]
  M[Manual Run] --> C
```

Counts enquiries created today (timezone from `Config`) by status and service, plus all-time status counts, plus invalid submissions (from the `Rejected` tab) today and all time.

## Error handling (`smartflow_error_handler.json`)

```mermaid
flowchart LR
  T[Error Trigger] --> C[Config] --> F[Format Error] --> N[Notify Administrator]
  F --> L[Log Error to Sheet]
```

Intake and the daily report name this workflow in their `errorWorkflow` setting. Customer-facing failures return 500.

## Configuration

Business settings (sheet ID, owner email, business name, timezone, categories, duplicate window, tab names, rate limits) are set once in `n8n/.env` and read by each workflow's `Config` node. Email templates are in the intake `Config` node. Daily report time is on the schedule node. Credentials are separate, in n8n's credential store.

## Scaling

The Sheets quota (about 15 enquiries per minute) and ID generation by max-plus-one are the first limits. To scale: replace the `Get Existing Rows`, `Duplicate Check` and `Append Enquiry` nodes with a PostgreSQL node using a unique constraint on (email, message hash) and a sequence for lead IDs. The webhook contract, form and email nodes stay unchanged.
