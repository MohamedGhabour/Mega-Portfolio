# Backup and Recovery

---

## What Needs Backing Up

| Data | Location | Criticality |
|------|---------|-------------|
| MongoDB database | VPS Docker volume or Atlas | Critical |
| Environment variable files | VPS `/srv/mega-portfolio/` | Critical |
| Nginx configuration | VPS `/etc/nginx/` | High |
| SSL certificates | VPS `/etc/ssl/cloudflare/` | High |
| Media files | Cloudflare R2 | High (R2 has built-in redundancy) |

---

## MongoDB Backup

### Atlas (Recommended)

MongoDB Atlas provides automatic continuous backups on M10+ clusters. Configure:
- **Snapshot frequency:** Daily
- **Retention:** 30 days
- **Point-in-time recovery:** Enabled on M10+

Manual export (supplement to Atlas backups):

```bash
mongodump \
  --uri="mongodb+srv://user:password@cluster.mongodb.net/megaportfolio" \
  --gzip \
  --archive="/backups/mongo-$(date +%Y%m%d-%H%M).gz"
```

### Self-Hosted VPS

If not using Atlas, run a daily cron job:

```bash
# /etc/cron.d/mongo-backup
0 2 * * * deploy /srv/scripts/backup-mongo.sh
```

```bash
#!/bin/bash
# /srv/scripts/backup-mongo.sh
set -e

BACKUP_DIR="/backups/mongodb"
DATE=$(date +%Y%m%d-%H%M)
ARCHIVE="$BACKUP_DIR/megaportfolio-$DATE.gz"

mkdir -p "$BACKUP_DIR"

docker exec mega-portfolio-mongodb mongodump \
  --db megaportfolio \
  --gzip \
  --archive > "$ARCHIVE"

# Remove backups older than 30 days
find "$BACKUP_DIR" -name "*.gz" -mtime +30 -delete

echo "Backup complete: $ARCHIVE"
```

---

## Backup Retention Policy

| Backup type | Retention | Location |
|-------------|----------|---------|
| Daily MongoDB snapshot | 30 days | Atlas / VPS `/backups/` |
| Weekly MongoDB export | 90 days | External (manual download) |
| Environment variable files | Indefinite | Secure password manager or encrypted offline storage |

**Decision required:** The owner must decide where weekly exports are stored (external encrypted drive, cloud storage with encryption, etc.).

---

## Recovery Procedures

### MongoDB Restore (Atlas)

1. Log into MongoDB Atlas
2. Navigate to cluster → Backup → Browse Snapshots
3. Select the snapshot to restore from
4. Choose: Restore to same cluster or download

### MongoDB Restore (Self-Hosted)

```bash
docker exec -i mega-portfolio-mongodb mongorestore \
  --db megaportfolio \
  --gzip \
  --archive < /backups/mongodb/megaportfolio-20261201-0200.gz
```

### Full Environment Recovery

If the VPS is lost:
1. Provision a new VPS (Hostinger)
2. Install Docker, Nginx
3. Configure SSH, firewall
4. Restore `/etc/nginx/` configuration
5. Restore SSL certificates (or reissue from Cloudflare)
6. Restore environment variable files from secure storage
7. Pull Docker images from container registry
8. Run `docker-compose -f docker-compose.prod.yml up -d`
9. Restore MongoDB from most recent backup
10. Verify DNS points to new VPS IP in Cloudflare

---

## RTO and RPO Targets

| Target | Value | Notes |
|--------|-------|-------|
| RPO (Recovery Point Objective) | 24 hours | Daily backup schedule |
| RTO (Recovery Time Objective) | 4 hours | Manual recovery steps |

These targets are suitable for a personal portfolio. If the site becomes business-critical, reduce RPO with more frequent backups and reduce RTO with infrastructure-as-code (Terraform/Ansible).

---

## Related Documents

- [docs/03-BACKEND/DATA_ARCHITECTURE.md](../03-BACKEND/DATA_ARCHITECTURE.md) — MongoDB schema and collections
- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — VPS directory structure
