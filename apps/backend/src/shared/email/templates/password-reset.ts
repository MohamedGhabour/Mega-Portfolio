export function passwordResetTemplate(opts: { name: string; resetUrl: string; expiresInMinutes: number }): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;background:#0f172a;color:#f1f5f9;padding:2rem;">
  <div style="max-width:480px;margin:0 auto;background:#1e293b;border-radius:0.75rem;padding:2rem;">
    <h1 style="color:#6366f1;margin-bottom:1rem;font-size:1.25rem;">Reset your password</h1>
    <p>Hi ${opts.name},</p>
    <p>We received a request to reset the password for your account. Click the button below to choose a new password:</p>
    <a href="${opts.resetUrl}" style="display:inline-block;background:#6366f1;color:white;padding:0.75rem 1.5rem;border-radius:0.5rem;text-decoration:none;margin:1rem 0;">Reset Password</a>
    <p style="color:#94a3b8;font-size:0.875rem;">This link expires in ${opts.expiresInMinutes} minutes. If you didn't request this, ignore this email.</p>
    <p style="color:#64748b;font-size:0.75rem;">If the button doesn't work, copy this link: ${opts.resetUrl}</p>
  </div>
</body>
</html>`
}
