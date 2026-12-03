# Deploying SmartFlow for a client

Runs on one small Linux server (1 vCPU, 2 GB RAM is enough) with Docker. Caddy provides HTTPS automatically. Only the form and the webhook are public; the n8n editor is reached through an SSH tunnel.

## Recommended setup and licensing

Install on the **client's own server, with the client's own Google account and domain**. You install, configure and maintain it. n8n's Sustainable Use License allows charging for building, setup, maintenance, training and consultancy. Read the n8n license FAQ before selling hosting or access to an n8n instance you run for several clients.

## Steps

1. **Server.** Ubuntu with Docker and the compose plugin. Open ports 80 and 443 only.
2. **DNS.** Two A records pointing at the server, e.g. `enquiry.client.com` (form) and `n8n.client.com` (webhook).
3. **Code.** Clone the repo to `/opt/smartflow`.
4. **Settings.** `cd deploy && cp .env.example .env`, then fill in domains, `N8N_ENCRYPTION_KEY` (`openssl rand -hex 32`, store it safely), sheet ID and owner email.
5. **Start.** `docker compose -f compose.prod.yaml up -d --build`. Caddy fetches certificates on first start.
6. **Open the editor** from your laptop: `ssh -L 5678:localhost:5678 user@server`, then browse to http://localhost:5678 and create the owner account.
7. **Google access** (see below), then import the three workflows from `n8n/`, attach credentials, publish error handler, daily report and intake.
8. **Allowed origins.** In the intake `Webhook` node set *Allowed Origins* to `https://enquiry.client.com` plus the client's website if you use the snippet, comma separated. Save and publish.
9. **Test.** Submit the form at `https://enquiry.client.com`, check the sheet row and both emails, then delete the test row.
10. **Backups.** Add the cron line from `deploy/backup.sh`, and copy `deploy/backups` off the server regularly (e.g. rclone). Backups need the same `N8N_ENCRYPTION_KEY` to restore.

All containers use `restart: unless-stopped`, so they come back after a reboot.

## Google access: avoid the 7-day expiry

n8n needs permission to write the client's sheet and send email as them. Google grants this through an OAuth app registered in Google Cloud.

- **Simplest:** in Google Cloud, *Google Auth Platform > Audience*, click **Publish app** (status *In production*). Tokens then stop expiring after 7 days. The app stays unverified, so sign-in shows a warning; that is fine for the client's own account (limit 100 users).
- **Alternative without OAuth:** a Google service account (JSON key) for Sheets, with the sheet shared to the service account's email, plus SMTP with a Gmail app password for email. Needs the Sheets nodes switched to service-account auth and the Gmail nodes replaced with *Send Email* (SMTP) nodes.

## Website integration

- **WordPress or plain HTML:** paste `embed/smartflow-form-snippet.html` into a Custom HTML block, set `WEBHOOK_URL` and `SERVICES` in it, and add the site's address to Allowed Origins.
- **Wix, Squarespace and other builders:** use `embed/iframe-snippet.html` pointing at the hosted form. No origin change needed.

## Limits to tell the client

- About 15 enquiries per minute (Google Sheets quota). Plenty for a small business; move to a database beyond that.
- Submissions are processed one at a time, about 4 seconds each. In a burst some visitors wait up to a minute.
