#!/usr/bin/env bash
# Nightly backup of SmartFlow n8n: workflows + credentials (still encrypted) + full data volume.
# Cron example (server):  0 2 * * *  /opt/smartflow/deploy/backup.sh >> /var/log/smartflow-backup.log 2>&1
# Restore needs the same N8N_ENCRYPTION_KEY. Copy backups off the server (e.g. rclone to cloud storage).
set -euo pipefail
cd "$(dirname "$0")"
STAMP=$(date +%Y%m%d-%H%M%S)
KEEP_DAYS=${KEEP_DAYS:-14}
COMPOSE="docker compose -f compose.prod.yaml"
mkdir -p backups
$COMPOSE exec -T n8n n8n export:workflow --all --output=/backups/workflows-$STAMP.json
$COMPOSE exec -T n8n n8n export:credentials --all --output=/backups/credentials-$STAMP.json
$COMPOSE exec -T n8n sh -c "tar czf /backups/n8n-data-$STAMP.tgz -C /home/node .n8n"
find backups -type f -mtime +"$KEEP_DAYS" -delete
echo "backup $STAMP done"
