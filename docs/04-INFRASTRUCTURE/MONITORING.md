# Monitoring

---

## Health Check Endpoint

The backend exposes a health endpoint used by all monitoring tools:

```
GET https://api.mohamed-ghabour.info/health

Response 200: { "status": "ok", "database": "connected", "uptime": 3600 }
Response 503: { "status": "degraded", "database": "disconnected" }
```

Docker also uses this for the container health check:

```yaml
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:4000/health"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

---

## Uptime Monitoring

**Decision required:** Choose an uptime monitoring service. Options:

| Service | Free tier | Features |
|---------|-----------|---------|
| UptimeRobot | 50 monitors, 5-min interval | HTTP, keyword, heartbeat |
| Better Uptime | 10 monitors, 3-min interval | Incident management, status page |
| Cloudflare Health Checks | Included with Cloudflare | HTTP monitoring |

**Recommended:** UptimeRobot free tier is sufficient for a personal portfolio.

**Monitors to configure:**

| Monitor | URL | Alert on |
|---------|-----|---------|
| Portfolio website | `https://mohamed-ghabour.info` | Non-2xx response |
| Backend API health | `https://api.mohamed-ghabour.info/health` | Non-200 or body `"degraded"` |
| Admin panel | `https://admin.mohamed-ghabour.info` | Non-2xx response |

---

## Alerting

Configure email alerts for all uptime monitors to the owner's email.

**Alert channels:**
- Email: immediate on down, daily digest
- SMS/push: optional for critical alerts (backend API down)

---

## Log Monitoring

Backend application logs (pino JSON) are captured by Docker:

```bash
# View live backend logs
docker logs -f mega-portfolio-backend

# View last 100 lines
docker logs --tail 100 mega-portfolio-backend

# Search for errors
docker logs mega-portfolio-backend 2>&1 | grep '"level":50'
# level 50 = error in pino
```

Nginx logs:

```bash
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

**Log retention on VPS:** Docker's JSON file logging driver is configured with `max-size: 50m` and `max-file: 5` (see deployment config). This keeps approximately 5 × 50 MB = 250 MB per service.

---

## Performance Monitoring

The frontend measures Core Web Vitals via Next.js's built-in reporting. Add to `apps/web/src/app/layout.tsx`:

```typescript
export function reportWebVitals(metric: NextWebVitalsMetric) {
  // In Phase 4, send to an analytics service
  console.log(metric)
}
```

**Future:** In Phase 4+, integrate with Vercel Analytics, Plausible, or a custom metrics endpoint.

---

## MongoDB Monitoring

If using Atlas:
- Atlas provides built-in monitoring dashboards (query performance, index suggestions, alert rules)
- Configure Atlas alerts for: high CPU, low disk space, replica set election

If self-hosted:
- Use `mongostat` and `mongotop` for ad-hoc monitoring
- Consider adding MongoDB Compass for a GUI view

---

## Incident Response Checklist

When the site goes down:

1. Check uptime monitor alert for which component is down
2. SSH to VPS: `docker ps` — are all containers running?
3. If backend is down: `docker logs mega-portfolio-backend` — look for startup errors
4. If MongoDB is down: `docker logs mega-portfolio-mongodb`
5. Check disk space: `df -h` — a full disk kills all processes
6. Check memory: `free -m`
7. If Nginx is down: `systemctl status nginx`, `nginx -t`
8. After fix: verify health endpoint returns 200

---

## Related Documents

- [docs/03-BACKEND/LOGGING_AND_MONITORING.md](../03-BACKEND/LOGGING_AND_MONITORING.md) — Application logging
- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — Docker configuration
