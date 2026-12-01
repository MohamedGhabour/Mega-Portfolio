# Domain and DNS

---

## Domain Structure

| Subdomain | Purpose |
|-----------|---------|
| `mohamed-ghabour.info` | Public portfolio website |
| `www.mohamed-ghabour.info` | Redirects to apex domain |
| `admin.mohamed-ghabour.info` | Admin panel (private) |
| `api.mohamed-ghabour.info` | Backend API |
| `cdn.mohamed-ghabour.info` | Media CDN (Cloudflare R2 custom domain) |

---

## Cloudflare DNS Configuration

All DNS is managed in Cloudflare. Records are proxied through Cloudflare CDN (orange cloud) for all public subdomains.

```
Type    Name         Content                      Proxy
A       @            <VPS IP>                     Proxied (orange)
A       www          <VPS IP>                     Proxied (orange)
CNAME   admin        @                            Proxied (orange)
CNAME   api          @                            Proxied (orange)
CNAME   cdn          <R2 bucket public URL>       Proxied (orange)
```

**Note:** `cdn` points to the R2 bucket's public URL, not the VPS. Cloudflare serves media files directly from R2 without touching the VPS.

---

## SSL Strategy

Cloudflare handles public TLS termination. The VPS uses **Cloudflare Origin Certificates** for the Cloudflare → VPS leg.

```
Visitor  ──HTTPS (Cloudflare cert)──►  Cloudflare  ──HTTPS (Origin cert)──►  VPS Nginx
```

This means:
- Public-facing connections use Cloudflare's browser-trusted certificates
- The Cloudflare → VPS connection is encrypted with an Origin Certificate (self-signed by Cloudflare, trusted by Cloudflare only)
- Cloudflare SSL/TLS mode: **Full (Strict)**

**Setup steps (owner):**
1. In Cloudflare dashboard → SSL/TLS → Origin Server → Create Certificate
2. Install the certificate on the VPS at `/etc/ssl/cloudflare/`
3. Configure Nginx to use the Origin Certificate
4. Set Cloudflare SSL mode to "Full (Strict)" to prevent downgrade attacks

---

## WWW to Apex Redirect

Configure in Cloudflare with a Redirect Rule:
- Match: `www.mohamed-ghabour.info`
- Redirect to: `https://mohamed-ghabour.info$request_uri` (301 permanent)

---

## HSTS

HSTS is set in the Nginx response headers via Helmet:

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

After 6 months of stable HTTPS, submit the domain to the [HSTS preload list](https://hstspreload.org/).

---

## R2 Custom Domain (CDN)

The CDN subdomain points to the R2 bucket's public URL. This allows media to be served from `cdn.mohamed-ghabour.info` instead of the R2 URL directly.

**Setup steps (owner):**
1. In Cloudflare R2 bucket settings → Custom Domains
2. Add `cdn.mohamed-ghabour.info`
3. Cloudflare automatically creates the CNAME DNS record

---

## Related Documents

- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — VPS Nginx configuration
- [architecture/DEPLOYMENT_ARCHITECTURE.md](../../architecture/DEPLOYMENT_ARCHITECTURE.md) — Nginx server blocks
