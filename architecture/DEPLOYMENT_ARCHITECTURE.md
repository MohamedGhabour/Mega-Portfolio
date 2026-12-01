# Deployment Architecture

---

## Production Topology

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLOUDFLARE EDGE                                   │
│                                                                             │
│  DNS + CDN + DDoS Protection + WAF                                          │
│                                                                             │
│  mohamed-ghabour.info ──────────────────────────────────────► VPS Nginx    │
│  admin.mohamed-ghabour.info ────────────────────────────────► VPS Nginx    │
│  api.mohamed-ghabour.info ──────────────────────────────────► VPS Nginx    │
│  cdn.mohamed-ghabour.info ──────────────────────────────────► R2 Bucket    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼ HTTPS (port 443)
┌─────────────────────────────────────────────────────────────────────────────┐
│                      HOSTINGER VPS (Ubuntu 22.04)                           │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  Nginx (reverse proxy + SSL termination)                             │   │
│  │                                                                     │   │
│  │  server: mohamed-ghabour.info ──────────► :3000 (Next.js)          │   │
│  │  server: admin.* ───────────────────────► /srv/admin/ (static)     │   │
│  │  server: api.* ─────────────────────────► :4000 (Backend API)      │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────────────────┐    │
│  │  Next.js App   │  │  Backend API   │  │  MongoDB                   │    │
│  │  [Docker]      │  │  [Docker]      │  │  [Docker]                  │    │
│  │  Port :3000    │  │  Port :4000    │  │  Port :27017 (internal)    │    │
│  └────────────────┘  └───────┬────────┘  └───────────────────────────┘    │
│                               │                                             │
│  ┌────────────────────────────▼────────────────────────────────────────┐   │
│  │  Docker network: mega-portfolio-net (bridge, internal only)          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  Admin Panel: static files served by Nginx from /srv/admin/dist/           │
│  (no container needed — Vite build output)                                  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Docker Compose

```yaml
# docker-compose.prod.yml
version: '3.9'

services:
  next:
    image: mega-portfolio/web:${TAG}
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:3000"
    env_file: .env.web
    networks:
      - app-net
    depends_on:
      - backend

  backend:
    image: mega-portfolio/backend:${TAG}
    restart: unless-stopped
    ports:
      - "127.0.0.1:4000:4000"
    env_file: .env.backend
    networks:
      - app-net
    depends_on:
      - mongodb
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:4000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  mongodb:
    image: mongo:7
    restart: unless-stopped
    volumes:
      - mongo-data:/data/db
    networks:
      - app-net
    # NOT exposed externally — only accessible within app-net

networks:
  app-net:
    driver: bridge

volumes:
  mongo-data:
```

---

## Nginx Configuration (sketch)

```nginx
# /etc/nginx/sites-available/mega-portfolio

# Portfolio website
server {
    listen 443 ssl http2;
    server_name mohamed-ghabour.info www.mohamed-ghabour.info;

    ssl_certificate /etc/letsencrypt/live/mohamed-ghabour.info/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/mohamed-ghabour.info/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Admin Panel (static files)
server {
    listen 443 ssl http2;
    server_name admin.mohamed-ghabour.info;

    root /srv/admin/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;  # SPA fallback
    }
}

# Backend API
server {
    listen 443 ssl http2;
    server_name api.mohamed-ghabour.info;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## SSL Certificates

SSL certificates are managed with **Certbot + Let's Encrypt** (or Cloudflare Origin Certificates). Cloudflare terminates public TLS; the VPS has origin certificates for the Cloudflare-to-VPS leg.

---

## Deployment Process

1. Push to `main` branch triggers CI
2. CI builds Docker images and runs tests
3. On success, CI pushes images to container registry
4. CD step SSH into VPS, pulls new images, runs `docker-compose up -d`
5. Zero-downtime via Docker rolling restart

See [docs/04-INFRASTRUCTURE/CI_CD.md](../docs/04-INFRASTRUCTURE/CI_CD.md) for the full pipeline.

---

## Related Documents

- [CONTAINER_ARCHITECTURE.md](CONTAINER_ARCHITECTURE.md) — Container breakdown
- [docs/04-INFRASTRUCTURE/PRODUCTION_ENVIRONMENT.md](../docs/04-INFRASTRUCTURE/PRODUCTION_ENVIRONMENT.md) — VPS specs
- [docs/04-INFRASTRUCTURE/CI_CD.md](../docs/04-INFRASTRUCTURE/CI_CD.md) — Deployment pipeline
