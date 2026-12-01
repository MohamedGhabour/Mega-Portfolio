# Infrastructure Documentation

This directory documents the production infrastructure, deployment process, and operational procedures for Mega Portfolio.

---

## Documents

| Document | Description |
|----------|-------------|
| [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) | VPS specs, OS, firewall, SSH hardening |
| [DOMAIN_AND_DNS.md](DOMAIN_AND_DNS.md) | Domain structure, Cloudflare DNS, SSL strategy |
| [ENVIRONMENT_MANAGEMENT.md](ENVIRONMENT_MANAGEMENT.md) | How environment variables are managed per environment |
| [CI_CD.md](CI_CD.md) | GitHub Actions pipeline — build, test, deploy |
| [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md) | Database backup schedule, recovery procedures |
| [MONITORING.md](MONITORING.md) | Uptime monitoring, health checks, alerting |

---

## Key Decisions

| Decision | Choice |
|----------|--------|
| VPS provider | Hostinger KVM VPS |
| OS | Ubuntu 22.04 LTS |
| Container runtime | Docker + Docker Compose |
| Reverse proxy | Nginx |
| DNS / CDN | Cloudflare |
| Media storage | Cloudflare R2 |
| SSL | Cloudflare Origin Certificates |
| CI/CD | GitHub Actions |

---

## Related Documents

- [architecture/DEPLOYMENT_ARCHITECTURE.md](../../architecture/DEPLOYMENT_ARCHITECTURE.md) — Topology diagram
- [docs/03-BACKEND/ENVIRONMENT_VARIABLES.md](../03-BACKEND/ENVIRONMENT_VARIABLES.md) — Backend env vars
