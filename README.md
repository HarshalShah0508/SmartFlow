# SmartFlow

Enquiry-handling automation built on [n8n](https://n8n.io), run locally with Docker.

## Status

Early stage. Workflow takes a hardcoded sample enquiry, assigns an ID and timestamp, then validates required fields. No real input source or output action yet.

## Repo layout

```
n8n/
├── compose.yaml                       # Docker Compose for local n8n
├── smartflow_first_workflow.json      # v1 workflow (3 nodes)
├── smartflow_first_workflow.backup.json  # identical backup of v1
└── smartflow_workflow_v2.json         # v2 workflow (4 nodes, adds enquiry ID)
```

## Setup

Requires Docker.

```bash
cd n8n
docker compose up -d
```

- UI: http://localhost:5678 (bound to `127.0.0.1` only)
- Container: `smartflow-n8n`
- Data persisted in named volume `n8n_data`
- Timezone: `Asia/Kolkata`

Stop: `docker compose down` (volume kept).

## Import a workflow

In n8n UI: **Workflows → Import from File** and pick a JSON from `n8n/`. Use `smartflow_workflow_v2.json` for latest.

## Workflows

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

## Known limitations

- Input hardcoded, no webhook or form trigger.
- Validation checks non-empty only, no email format check.
- Enquiry ID uses `Math.random()`, not cryptographically secure. Fine for labels, not for secrets.
- Both IF branches (valid / invalid) unconnected, nothing happens after validation.
- No credentials or integrations configured.

## Next steps

- Replace Manual Trigger with Webhook or Form trigger.
- Add email format validation.
- Handle valid branch (store enquiry, notify) and invalid branch (reject/log).
