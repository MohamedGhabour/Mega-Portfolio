'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(2000),
})

type ContactFormData = z.infer<typeof contactSchema>

type FormStatus = 'idle' | 'submitting' | 'success' | 'error'

export default function ContactPage() {
  const t = useTranslations('Contact')
  const [status, setStatus] = useState<FormStatus>('idle')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({ resolver: zodResolver(contactSchema) })

  async function onSubmit(data: ContactFormData) {
    setStatus('submitting')
    try {
      const apiUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000'
      const res = await fetch(`${apiUrl}/api/v1/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as { error?: { message?: string } }).error?.message ?? 'Submission failed')
      }
      setStatus('success')
      reset()
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="mb-12">
        <p className="mb-2 text-sm font-medium tracking-widest text-[var(--color-primary)] uppercase">
          {t('title')}
        </p>
        <h1 className="mb-4 text-4xl font-bold text-[var(--color-foreground)] sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-[var(--color-muted-foreground)]">{t('subtitle')}</p>
      </div>

      <div className="grid gap-12 lg:grid-cols-5">
        {/* Form */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name" required>{t('form.name')}</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  error={!!errors.name}
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-[var(--color-destructive)]" role="alert">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" required>{t('form.email')}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  error={!!errors.email}
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs text-[var(--color-destructive)]" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject" required>{t('form.subject')}</Label>
              <Input
                id="subject"
                error={!!errors.subject}
                {...register('subject')}
              />
              {errors.subject && (
                <p className="text-xs text-[var(--color-destructive)]" role="alert">
                  {errors.subject.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="message" required>{t('form.message')}</Label>
              <Textarea
                id="message"
                rows={6}
                error={!!errors.message}
                {...register('message')}
              />
              {errors.message && (
                <p className="text-xs text-[var(--color-destructive)]" role="alert">
                  {errors.message.message}
                </p>
              )}
            </div>

            {status === 'success' && (
              <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-600 dark:text-green-400" role="status">
                {t('form.success')}
              </div>
            )}

            {status === 'error' && (
              <div className="rounded-lg border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/10 p-4 text-sm text-[var(--color-destructive)]" role="alert">
                {t('form.error')}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              loading={status === 'submitting'}
              className="w-full sm:w-auto"
            >
              {status === 'submitting' ? t('form.sending') : t('form.send')}
            </Button>
          </form>
        </div>

        {/* Info */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8">
            <h2 className="mb-6 text-lg font-semibold text-[var(--color-foreground)]">
              {t('directContact')}
            </h2>

            <div className="space-y-5">
              <div className="flex gap-3">
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-muted)]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-primary)]" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted-foreground)]">Email</p>
                  <a
                    href="mailto:hello@mohamed-ghabour.info"
                    className="text-sm font-medium text-[var(--color-foreground)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    hello@mohamed-ghabour.info
                  </a>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-muted)]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-primary)]" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted-foreground)]">Response time</p>
                  <p className="text-sm font-medium text-[var(--color-foreground)]">
                    {t('responseTime')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
