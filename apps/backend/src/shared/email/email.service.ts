import { Resend } from 'resend'
import { config } from '../../config'

let resend: Resend | null = null
if (config.RESEND_API_KEY) {
  resend = new Resend(config.RESEND_API_KEY)
}

export interface SendEmailOptions {
  to: string | string[]
  subject: string
  html: string
}

export async function sendEmail(opts: SendEmailOptions): Promise<void> {
  if (!resend) {
    console.log('[email:disabled] would send to', opts.to, '—', opts.subject)
    return
  }
  const { error } = await resend.emails.send({
    from: config.EMAIL_FROM,
    to: Array.isArray(opts.to) ? opts.to : [opts.to],
    subject: opts.subject,
    html: opts.html,
  })
  if (error) {
    console.error('[email:error]', error)
  }
}
