export function bookingPendingTemplate(opts: { name: string; serviceName: string; date: string }): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;background:#0f172a;color:#f1f5f9;padding:2rem;">
  <div style="max-width:480px;margin:0 auto;background:#1e293b;border-radius:0.75rem;padding:2rem;">
    <h1 style="color:#6366f1;margin-bottom:1rem;font-size:1.25rem;">Booking Received</h1>
    <p>Hi ${opts.name},</p>
    <p>Your booking request for <strong>${opts.serviceName}</strong> has been received and is pending confirmation.</p>
    <div style="background:#0f172a;border-radius:0.5rem;padding:1rem;margin:1rem 0;">
      <p style="margin:0;color:#94a3b8;font-size:0.875rem;">Requested date: <strong style="color:#f1f5f9;">${opts.date}</strong></p>
    </div>
    <p style="color:#94a3b8;font-size:0.875rem;">You will receive another email once your booking is confirmed.</p>
  </div>
</body>
</html>`
}

export function bookingConfirmedTemplate(opts: { name: string; serviceName: string; date: string; meetingUrl?: string }): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;background:#0f172a;color:#f1f5f9;padding:2rem;">
  <div style="max-width:480px;margin:0 auto;background:#1e293b;border-radius:0.75rem;padding:2rem;">
    <h1 style="color:#22c55e;margin-bottom:1rem;font-size:1.25rem;">Booking Confirmed</h1>
    <p>Hi ${opts.name},</p>
    <p>Your booking for <strong>${opts.serviceName}</strong> has been confirmed.</p>
    <div style="background:#0f172a;border-radius:0.5rem;padding:1rem;margin:1rem 0;">
      <p style="margin:0;color:#94a3b8;font-size:0.875rem;">Date: <strong style="color:#f1f5f9;">${opts.date}</strong></p>
      ${opts.meetingUrl ? `<p style="margin:0.5rem 0 0;color:#94a3b8;font-size:0.875rem;">Meeting: <a href="${opts.meetingUrl}" style="color:#6366f1;">${opts.meetingUrl}</a></p>` : ''}
    </div>
    <p style="color:#94a3b8;font-size:0.875rem;">If you need to reschedule or cancel, please get in touch.</p>
  </div>
</body>
</html>`
}

export function bookingCancelledTemplate(opts: { name: string; serviceName: string; date: string }): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;background:#0f172a;color:#f1f5f9;padding:2rem;">
  <div style="max-width:480px;margin:0 auto;background:#1e293b;border-radius:0.75rem;padding:2rem;">
    <h1 style="color:#f87171;margin-bottom:1rem;font-size:1.25rem;">Booking Cancelled</h1>
    <p>Hi ${opts.name},</p>
    <p>Your booking for <strong>${opts.serviceName}</strong> on ${opts.date} has been cancelled.</p>
    <p style="color:#94a3b8;font-size:0.875rem;">If you'd like to reschedule, feel free to book again.</p>
  </div>
</body>
</html>`
}
