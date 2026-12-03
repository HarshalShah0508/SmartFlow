# Client setup checklist

Use for every new client. Tick each item.

## Before starting (get from the client)
- [ ] Business name, owner email (receives alerts and reports)
- [ ] Service categories for the form
- [ ] Timezone and preferred daily report time
- [ ] Website platform (WordPress, Wix, other) and admin access or a contact who can paste a snippet
- [ ] Domain and DNS access for two subdomains (form, webhook)
- [ ] Server (client's own VPS) or agreement on where it runs
- [ ] Google account to own the sheet and send the emails

## Google
- [ ] Sheet created with tabs and headers: `Enquiries`, `Error Log`, `Rejected`, `Duplicates` (see README)
- [ ] Status column dropdown: New, Contacted, In Progress, Closed, Rejected
- [ ] Google Cloud project, Sheets and Gmail APIs enabled
- [ ] OAuth client created, redirect `http://localhost:5678/rest/oauth2-credential/callback`
- [ ] OAuth app published to *In production* (no 7-day expiry)

## Server
- [ ] `deploy/.env` filled in, `N8N_ENCRYPTION_KEY` generated and stored safely (password manager)
- [ ] `docker compose -f compose.prod.yaml up -d --build`, HTTPS works on both domains
- [ ] n8n owner account created through the SSH tunnel
- [ ] Credentials created and attached; three workflows imported and published
- [ ] Webhook *Allowed Origins* set to the form domain and client site
- [ ] Backup cron added, first backup copied off the server

## Website
- [ ] Snippet (WordPress) or iframe (Wix) added, test submission from the live site works

## Acceptance test with the client
- [ ] Valid enquiry: row, customer email, owner email
- [ ] Same enquiry again: "Already received", row in Duplicates
- [ ] Bad email: error shown, row in Rejected
- [ ] Change a status, run the report manually, numbers match
- [ ] Test rows deleted, lead IDs restart at SF-1001

## Handover
- [ ] Owner guide (`docs/owner-guide.md`) sent and walked through
- [ ] Support contact and maintenance terms agreed
