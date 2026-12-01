# Production Environment

---

## VPS Specification

| Attribute | Value |
|-----------|-------|
| Provider | Hostinger |
| Plan | KVM VPS (minimum: KVM 2 or equivalent) |
| OS | Ubuntu 22.04 LTS |
| CPU | 2 vCPU (minimum) |
| RAM | 8 GB (minimum; 4 GB is marginal with MongoDB) |
| Storage | 100 GB NVMe SSD |
| Bandwidth | Unmetered (Hostinger policy) |
| Data center | Owner selects — closest to expected primary audience |

**Decision required:** The exact VPS plan and data center are the owner's choice. The minimum specs above ensure MongoDB, Node.js, and Next.js can run simultaneously without memory pressure.

---

## Software Stack

| Software | Version | Purpose |
|----------|---------|---------|
| Ubuntu | 22.04 LTS | Operating system |
| Docker | Latest stable | Container runtime |
| Docker Compose | v2.x | Multi-container orchestration |
| Nginx | Latest stable | Reverse proxy + static file serving |
| Certbot | Latest | Let's Encrypt SSL (if not using Cloudflare Origin Certs) |

---

## Firewall Rules

Using `ufw` (Ubuntu Uncomplicated Firewall):

```bash
# Allow only necessary ports
ufw allow ssh          # Port 22 — only from known IPs if possible
ufw allow 80/tcp       # HTTP (redirects to HTTPS via Nginx)
ufw allow 443/tcp      # HTTPS
ufw deny 27017         # MongoDB — never expose externally
ufw deny 3000          # Next.js — accessed only via Nginx
ufw deny 4000          # Backend — accessed only via Nginx
ufw enable
```

**Rule:** MongoDB (27017), Next.js (3000), and Backend API (4000) are bound to `127.0.0.1` only. They are never exposed to the public internet — only Nginx on ports 80/443 is public.

---

## SSH Hardening

```
# /etc/ssh/sshd_config (relevant lines)
PermitRootLogin no
PasswordAuthentication no     # Key-based auth only
PubkeyAuthentication yes
AllowUsers deploy             # Only the deploy user can SSH
Port 22                       # Consider changing to a non-standard port
```

SSH access uses a dedicated `deploy` user with sudo access only for deployment commands.

---

## User Accounts

| User | Purpose |
|------|---------|
| `root` | Disabled for SSH |
| `deploy` | Owns application files, runs Docker Compose, used by CI/CD |
| System users | Docker daemon, Nginx, etc. |

---

## Directory Structure on VPS

```
/srv/
├── mega-portfolio/
│   ├── docker-compose.prod.yml
│   ├── .env.backend       ← Backend environment variables (never committed to git)
│   ├── .env.web           ← Next.js environment variables
│   └── ...
└── admin/
    └── dist/              ← Admin Panel static build output
        └── index.html
        └── assets/

/var/log/
└── nginx/
    ├── access.log
    └── error.log
```

---

## Monitoring

See [MONITORING.md](MONITORING.md) for uptime monitoring, health check endpoints, and alerting configuration.

---

## Related Documents

- [architecture/DEPLOYMENT_ARCHITECTURE.md](../../architecture/DEPLOYMENT_ARCHITECTURE.md) — Docker Compose and Nginx configuration
- [DOMAIN_AND_DNS.md](DOMAIN_AND_DNS.md) — SSL and DNS
