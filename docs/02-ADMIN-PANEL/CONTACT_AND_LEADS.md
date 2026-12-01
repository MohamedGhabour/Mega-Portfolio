# Contact and Lead Management

---

## Inquiry Inbox

The contacts page shows all contact form submissions from the public site.

### Inquiry States

| State | Meaning |
|-------|---------|
| `new` | Just received, unread |
| `read` | Admin opened the inquiry |
| `replied` | Admin replied via email |
| `archived` | No further action needed |
| `spam` | Marked as spam |

### Inbox UI

- List view: sender name, subject, preview, state badge, received date
- Badge on sidebar nav showing count of unread inquiries
- Filter by state
- Bulk archive/mark-as-spam

### Inquiry Detail

```typescript
interface ContactInquiry {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'read' | 'replied' | 'archived' | 'spam'
  submittedAt: string
  ipAddress: string   // for spam analysis — not displayed in UI
  notes?: string      // admin-only internal notes
}
```

---

## Status Management

```
GET    /api/v1/contact                   → list inquiries (admin view)
GET    /api/v1/contact/:id               → get inquiry detail
PATCH  /api/v1/contact/:id/status        → update status
  Body: { status: "read" | "replied" | "archived" | "spam" }
```

Opening an inquiry detail automatically transitions it from `new` to `read`.

---

## Reply Flow

The Admin Panel does not send emails directly. The reply flow:

1. Admin clicks "Reply" on an inquiry
2. Admin's default email client opens with `mailto:visitor@example.com?subject=Re: ...` pre-filled
3. Admin sends via their email client
4. Admin clicks "Mark as replied" in the Admin Panel

This approach avoids storing email credentials in the admin SPA or backend for outbound mail on behalf of the owner. The owner replies from their personal email, maintaining a natural conversation thread.

**Alternative:** If the admin wants to send replies through the platform (tracked in audit log), the backend can support `POST /api/v1/contact/:id/reply` with the reply content, which uses the configured email provider (Resend) to send on behalf of the owner's configured from-email. This is a Phase 6+ feature decision for the owner.

---

## Spam Protection on Submission

Contact form submissions go through server-side protection:
- Rate limiting: 5 submissions per hour per IP
- Honeypot field (invisible to humans, bots fill it in → reject)
- Optional: hCaptcha or Turnstile integration (Phase 9)

---

## API Contracts

```
GET  /api/v1/contact               → list all inquiries
     Query: ?status=new&page=1&limit=25
GET  /api/v1/contact/:id           → get inquiry detail
     Side effect: marks as "read" if status was "new"
PATCH /api/v1/contact/:id/status   → update status
     Requires: super_admin role
DELETE /api/v1/contact/:id         → hard delete (spam cleanup)
     Requires: super_admin role
```

---

## Related Documents

- [docs/03-BACKEND/MODULE_CONTRACTS.md](../03-BACKEND/MODULE_CONTRACTS.md) — Contact API
