# Post-Deployment Smoke Tests

**Mega Portfolio — Manual verification after first deployment.**  
Run these after the full deployment is complete (all three apps live, DNS propagated, admin user seeded).

Replace `DOMAIN` with `mohamed-ghabour.info` throughout.

---

## 1. Backend Health

```bash
curl https://api.DOMAIN/health
```

**Expected:**
```json
{"status":"ok","database":"connected","uptime":42}
```

**Fail:** Any non-200 response, or `"database":"disconnected"`.

---

## 2. CORS Allowed Origins

```bash
# Should succeed (web app origin)
curl -sI -H "Origin: https://DOMAIN" https://api.DOMAIN/api/v1/projects \
  | grep -i "access-control"

# Should succeed (admin origin)
curl -sI -H "Origin: https://admin.DOMAIN" https://api.DOMAIN/api/v1/admin/login \
  | grep -i "access-control"

# Should NOT return Allow-Origin header (unknown origin)
curl -sI -H "Origin: https://evil.com" https://api.DOMAIN/api/v1/projects \
  | grep -i "access-control-allow-origin"
```

**Expected:** First two show `access-control-allow-origin` matching the respective origin. Third shows nothing (or origin is absent).

---

## 3. Protected Endpoint Returns 401

```bash
curl -s -o /dev/null -w "%{http_code}" \
  https://api.DOMAIN/api/v1/admin/projects
```

**Expected:** `401`

---

## 4. Public Website Loads

Open `https://DOMAIN` in a browser:

- [ ] Page loads without JS errors in console
- [ ] Navigation links work (About, Projects, Blog, Skills, Services, Contact)
- [ ] Language switcher changes locale (EN ↔ AR)
- [ ] Dark/light mode toggle works
- [ ] Projects page loads project cards (data from backend)
- [ ] Blog page loads posts (data from backend)

---

## 5. Admin Panel Login

Open `https://admin.DOMAIN` in a browser:

- [ ] Login page renders
- [ ] Enter admin email + password → page advances to TOTP step
- [ ] Enter wrong TOTP code → error shown, not logged in
- [ ] Enter correct TOTP code → redirected to dashboard
- [ ] Dashboard shows counts (projects, blog posts)

**Cookie check (DevTools → Application → Cookies → `admin.DOMAIN`):**
- [ ] `admin_refresh_token` present
- [ ] `HttpOnly` checked
- [ ] `Secure` checked
- [ ] `SameSite` = `Strict`
- [ ] `Path` = `/api/v1/auth/admin`

**Storage check (DevTools → Application → Local Storage and Session Storage):**
- [ ] No JWT or token in localStorage
- [ ] No JWT or token in sessionStorage

---

## 6. Admin CRUD — Projects

Logged in to admin panel:

- [ ] Projects list loads
- [ ] Click "New Project" → form opens
- [ ] Fill in title, slug, description → click Save → project appears in list
- [ ] Edit the project → change title → save → list updates
- [ ] Soft-delete the project → it disappears from list (still exists in DB with `deletedAt`)
- [ ] Go to public site `/projects` — deleted project is NOT shown

---

## 7. Admin CRUD — Blog Posts

- [ ] Blog posts list loads
- [ ] Click "New Post" → form opens
- [ ] Fill in title, slug, body (English + Arabic) → save
- [ ] Switch to Markdown preview → content renders
- [ ] Publish the post → appears on public site `/blog`

---

## 8. File Upload via Admin

- [ ] In a project or blog post form, attempt to upload an image
- [ ] Valid JPEG/PNG/WebP → uploads successfully, thumbnail shown
- [ ] Public CDN URL (`https://cdn.DOMAIN/...`) is accessible from browser

**Security test:**
- [ ] Rename a `.html` file to `.jpg`, attempt upload → should be rejected with an error message (magic-byte validation)

---

## 9. Email Delivery

- [ ] Submit the contact form on the public site → check the visitor's inbox for confirmation email
- [ ] Create a booking on the public site → check the visitor's inbox for booking pending email
- [ ] In admin, confirm the booking → check the visitor's inbox for booking confirmed email

**If email is not received within 5 minutes:** Check Resend dashboard → Logs for delivery status and errors.

---

## 10. Sitemap & SEO

```bash
curl -s https://DOMAIN/sitemap.xml | head -20
```

**Expected:** Valid XML with URLs starting `https://DOMAIN/en/` and `https://DOMAIN/ar/`.

```bash
curl -s https://DOMAIN/robots.txt
```

**Expected:** File present, points to sitemap, allows crawlers for public pages.

---

## 11. Token Refresh

After logging in to the admin panel:

1. Wait 15 minutes (access token TTL)
2. Perform any admin action (e.g., load projects list)
3. **Expected:** Action succeeds silently — the SPA refreshed the access token using the refresh token cookie without requiring re-login

**If this fails:** The refresh token endpoint (`POST /api/v1/auth/admin/refresh`) is not being called, or the cookie is not being sent. Check `vercel.json` proxy routes for the admin.

---

## 12. Logout

In admin panel:

- [ ] Click logout
- [ ] Redirected to login page
- [ ] `admin_refresh_token` cookie is cleared
- [ ] Navigating back does not restore the session

---

## 13. Internationalization

- [ ] `/en/about` loads in English
- [ ] `/ar/about` loads in Arabic with RTL layout
- [ ] Language switcher on `/en/about` navigates to `/ar/about`
- [ ] Switching locale preserves the current page (e.g., `/en/projects` → `/ar/projects`)

---

## 14. 404 Handling

```bash
curl -s -o /dev/null -w "%{http_code}" https://DOMAIN/this-page-does-not-exist
```

**Expected:** `404` (Next.js serves the custom not-found page)

```bash
curl -s -o /dev/null -w "%{http_code}" https://api.DOMAIN/api/v1/nonexistent-route
```

**Expected:** `404` with JSON body `{"message":"Not found"}`

---

## 15. Performance Baseline

Using browser DevTools → Network (disable cache):

- [ ] Home page loads in < 3s on simulated Fast 3G
- [ ] Largest Contentful Paint (LCP) < 2.5s
- [ ] No render-blocking resources

---

## Failure Escalation

| Severity | Action |
|----------|--------|
| Health check fails | Check Railway logs immediately — likely startup crash due to missing env var |
| Admin login broken | Verify `vercel.json` proxy routes; check backend CORS_ORIGINS; check Railway logs |
| No data on public site | Verify `NEXT_PUBLIC_API_URL` in Vercel matches actual backend URL |
| Emails not sending | Check Resend domain verification and API key in Railway env |
| File uploads fail | Check R2 credentials and CORS configuration |
