# Domain and DNS

---

## Domain Structure

| Subdomain | Purpose | Resolves to |
|-----------|---------|-------------|
| `mohamed-ghabour.info` | Public portfolio website | Vercel |
| `www.mohamed-ghabour.info` | Redirects to apex | Vercel |
| `admin.mohamed-ghabour.info` | Admin panel (private) | Vercel |
| `api.mohamed-ghabour.info` | Backend API | Railway |
| `cdn.mohamed-ghabour.info` | Media CDN | Cloudflare R2 |

**Domain registration:** Hostinger (registrar only). Nameservers are **delegated to Cloudflare** — all DNS management happens in Cloudflare, not Hostinger.

---

## Cloudflare DNS Records

| Type | Name | Content | Proxy | Notes |
|------|------|---------|-------|-------|
| `CNAME` | `@` | `cname.vercel-dns.com` | Proxied ☁️ | Frontend |
| `CNAME` | `www` | `cname.vercel-dns.com` | Proxied ☁️ | Redirect to apex |
| `CNAME` | `admin` | `cname.vercel-dns.com` | Proxied ☁️ | Admin Panel |
| `CNAME` | `api` | `<railway-public-url>.railway.app` | Proxied ☁️ | Backend API |
| `CNAME` | `cdn` | Auto-created by R2 custom domain | Proxied ☁️ | Media CDN |

> **Note:** The exact Railway public URL (`<service>.up.railway.app`) is found in the Railway dashboard after creating the backend service. Add it here when known.

All public subdomains use **Proxied (orange cloud)** — traffic routes through Cloudflare CDN and DDoS protection before reaching Vercel or Railway.

---

## Nameserver Setup (One-time)

In Hostinger domain settings, replace Hostinger nameservers with Cloudflare's:

```
ns1.cloudflare.com
ns2.cloudflare.com
```

After this change, all DNS is managed exclusively in Cloudflare. Hostinger is only the registrar.

---

## SSL / TLS

| Leg | Certificate | Mode |
|-----|------------|------|
| Visitor → Cloudflare | Cloudflare Universal SSL (auto-renewed) | Full (Strict) |
| Cloudflare → Vercel | Vercel manages its own TLS | Full (Strict) |
| Cloudflare → Railway | Railway manages its own TLS | Full (Strict) |

Cloudflare SSL/TLS mode must be set to **Full (Strict)** in the Cloudflare dashboard. This ensures the Cloudflare → origin leg is also encrypted and certificate-validated.

There are no self-managed certificates. Vercel and Railway both provision and auto-renew TLS automatically.

---

## WWW → Apex Redirect

Configure in Cloudflare: **Rules → Redirect Rules**

- Match: `www.mohamed-ghabour.info`
- Redirect to: `https://mohamed-ghabour.info${uri}` — 301 permanent

---

## Custom Domain Setup per Platform

### Vercel — Frontend

1. In Vercel project settings → Domains → Add `mohamed-ghabour.info`
2. Vercel shows the required CNAME value → add it in Cloudflare DNS
3. Add `www.mohamed-ghabour.info` as an alias in Vercel (it redirects to apex automatically)
4. Vercel provisions the TLS certificate automatically

### Vercel — Admin Panel

1. In the **admin Vercel project** settings → Domains → Add `admin.mohamed-ghabour.info`
2. Add the CNAME in Cloudflare DNS pointing to `cname.vercel-dns.com`
3. Vercel provisions TLS automatically

### Railway — Backend

1. In Railway service settings → Networking → Custom Domain
2. Add `api.mohamed-ghabour.info`
3. Railway shows the required CNAME → add it in Cloudflare DNS
4. Railway provisions TLS automatically

### Cloudflare R2 — CDN

1. In Cloudflare R2 bucket → Settings → Custom Domains
2. Add `cdn.mohamed-ghabour.info`
3. Cloudflare automatically creates the CNAME DNS record for `cdn`
4. TLS is handled by Cloudflare

---

## HSTS

HSTS is set in the backend via Helmet and in Vercel response headers:

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

After 6 months of stable HTTPS, submit the domain to the [HSTS preload list](https://hstspreload.org/).

---

## Cloudflare Security Settings

Enable these in the Cloudflare dashboard for `mohamed-ghabour.info`:

| Setting | Value | Reason |
|---------|-------|--------|
| SSL/TLS mode | Full (Strict) | Prevents downgrade attacks |
| Always Use HTTPS | On | Redirect all HTTP to HTTPS |
| Minimum TLS Version | TLS 1.2 | Drop obsolete protocols |
| Automatic HTTPS Rewrites | On | Fix mixed content warnings |
| Bot Fight Mode | On | Block basic scrapers |
| WAF | On (free rules) | Block common attack patterns |

---

## Related Documents

- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — Platform configuration details
- [architecture/DEPLOYMENT_ARCHITECTURE.md](../../architecture/DEPLOYMENT_ARCHITECTURE.md) — Full topology
