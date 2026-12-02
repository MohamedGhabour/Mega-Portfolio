export function contactConfirmationTemplate(opts: { name: string; subject: string }): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;background:#0f172a;color:#f1f5f9;padding:2rem;">
  <div style="max-width:480px;margin:0 auto;background:#1e293b;border-radius:0.75rem;padding:2rem;">
    <h1 style="color:#6366f1;margin-bottom:1rem;font-size:1.25rem;">Message received</h1>
    <p>Hi ${opts.name},</p>
    <p>Thanks for reaching out! I've received your message regarding <strong>"${opts.subject}"</strong> and will get back to you as soon as possible.</p>
    <p style="color:#94a3b8;font-size:0.875rem;">Typical response time is 1–2 business days.</p>
  </div>
</body>
</html>`
}
