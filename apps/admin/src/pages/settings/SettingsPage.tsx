import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useRef, useEffect } from 'react'
import { api } from '../../lib/api'
import type { SocialLinks, MfaSetupResult, MfaEnrollResult } from '@mega/types'

// ─── OTP boxes ───────────────────────────────────────────────────────────────
function OtpInput({ value, onChange, onComplete }: {
  value: string
  onChange: (v: string) => void
  onComplete: (code: string) => void
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const digits = value.padEnd(6, '').split('').slice(0, 6)

  const focus = (i: number) => inputs.current[Math.max(0, Math.min(5, i))]?.focus()

  // Focus first box on mount
  useEffect(() => { setTimeout(() => focus(0), 50) }, [])

  const handleChange = (i: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1)
    const next = digits.map((d, idx) => (idx === i ? digit : d)).join('').replace(/ /g, '')
    onChange(next)
    if (digit && i < 5) focus(i + 1)
    if (next.replace(/ /g, '').length === 6 && !next.includes(' ')) onComplete(next)
  }

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace') {
      if (!digits[i]) focus(i - 1)
      onChange(digits.map((d, idx) => (idx === i ? '' : d)).join(''))
    }
    if (e.key === 'ArrowLeft') focus(i - 1)
    if (e.key === 'ArrowRight') focus(i + 1)
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    onChange(pasted)
    focus(Math.min(pasted.length, 5))
    if (pasted.length === 6) onComplete(pasted)
  }

  return (
    <div style={{ display: 'flex', gap: '8px', margin: '1rem 0' }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={el => { inputs.current[i] = el }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[i] ?? ''}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onClick={() => focus(i)}
          style={{
            width: '42px', height: '48px', textAlign: 'center',
            fontSize: '1.3rem', fontWeight: '600',
            background: '#0f172a',
            border: `2px solid ${digits[i] ? '#6366f1' : '#334155'}`,
            borderRadius: '0.5rem', color: '#f1f5f9',
            outline: 'none', caretColor: 'transparent', transition: 'border-color 0.15s',
            cursor: 'text',
          }}
        />
      ))}
    </div>
  )
}

// ─── MFA Section ─────────────────────────────────────────────────────────────
function MfaSection() {
  const [step, setStep] = useState<'idle' | 'scan' | 'verify' | 'done'>('idle')
  const [setup, setSetup] = useState<MfaSetupResult | null>(null)
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const enrollMutation = useMutation({
    mutationFn: () => api.post<{ data: MfaSetupResult }>('/auth/admin/mfa/enroll').then(r => r.data.data),
    onSuccess: (data) => { setSetup(data); setStep('scan'); setErr(null) },
    onError: () => setErr('Failed to start MFA enrollment. Try again.'),
  })

  const verifyMutation = useMutation({
    mutationFn: (c: string) => api.post<{ data: MfaEnrollResult }>('/auth/admin/mfa/verify-enrollment', { code: c }).then(r => r.data.data),
    onSuccess: (data) => { setBackupCodes(data.backupCodes); setStep('done'); setErr(null) },
    onError: () => { setErr('Invalid code. Try again.'); setCode('') },
  })

  const reset = () => { setStep('idle'); setSetup(null); setCode(''); setErr(null) }

  // ── Step indicator ──
  const steps = ['Enable', 'Scan QR', 'Verify', 'Done']
  const stepIdx = { idle: 0, scan: 1, verify: 2, done: 3 }[step]
  const StepBar = () => (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', gap: '0' }}>
      {steps.map((s, i) => (
        <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < steps.length - 1 ? 1 : 'none' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700,
              background: i < stepIdx ? '#22c55e' : i === stepIdx ? '#6366f1' : '#1e3a5f',
              color: i <= stepIdx ? 'white' : '#475569',
            }}>
              {i < stepIdx ? '✓' : i + 1}
            </div>
            <span style={{ fontSize: '0.65rem', color: i === stepIdx ? '#a5b4fc' : '#475569', whiteSpace: 'nowrap' }}>{s}</span>
          </div>
          {i < steps.length - 1 && (
            <div style={{ flex: 1, height: '2px', background: i < stepIdx ? '#22c55e' : '#1e3a5f', margin: '0 4px', marginBottom: '20px' }} />
          )}
        </div>
      ))}
    </div>
  )

  if (step === 'done') {
    return (
      <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px', marginTop: '1.5rem' }}>
        <StepBar />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ width: '40px', height: '40px', background: 'rgba(34,197,94,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div>
            <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, margin: 0 }}>MFA is now enabled!</h2>
            <p style={{ color: '#64748b', fontSize: '0.8rem', margin: 0 }}>Your account is protected with 2FA.</p>
          </div>
        </div>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Save these backup codes — each works once if you lose your authenticator app.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: '#0f172a', borderRadius: '0.5rem', padding: '1rem' }}>
          {backupCodes.map((c, i) => (
            <code key={i} style={{ color: '#a5b4fc', fontSize: '0.85rem', fontFamily: 'monospace', letterSpacing: '0.1em' }}>{c}</code>
          ))}
        </div>
        <button
          onClick={() => navigator.clipboard.writeText(backupCodes.join('\n'))}
          style={{ marginTop: '1rem', background: 'transparent', border: '1px solid #334155', color: '#94a3b8', padding: '0.5rem 1rem', borderRadius: '0.375rem', cursor: 'pointer', fontSize: '0.8rem' }}
        >
          Copy all codes
        </button>
      </div>
    )
  }

  if (step === 'verify') {
    return (
      <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px', marginTop: '1.5rem' }}>
        <StepBar />
        <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, marginBottom: '0.4rem' }}>Enter the code from your app</h2>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
          Open your authenticator app and enter the 6-digit code shown for this account.
        </p>
        {err && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '0.6rem 0.875rem', borderRadius: '0.375rem', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
            {err}
          </div>
        )}
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={(c) => verifyMutation.mutate(c)}
        />
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => verifyMutation.mutate(code)}
            disabled={code.length < 6 || verifyMutation.isPending}
            style={{ background: code.length === 6 && !verifyMutation.isPending ? '#6366f1' : '#1e3a5f', color: code.length === 6 ? 'white' : '#475569', border: 'none', padding: '0.65rem 1.5rem', borderRadius: '0.5rem', cursor: code.length === 6 ? 'pointer' : 'not-allowed', fontSize: '0.9rem', fontWeight: 600 }}
          >
            {verifyMutation.isPending ? 'Verifying…' : 'Verify & Enable'}
          </button>
          <button onClick={reset} style={{ background: 'transparent', border: '1px solid #334155', color: '#64748b', padding: '0.65rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  if (step === 'scan' && setup) {
    return (
      <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px', marginTop: '1.5rem' }}>
        <StepBar />
        <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, marginBottom: '0.4rem' }}>Scan with your authenticator app</h2>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
          Use Google Authenticator, Authy, or any TOTP app to scan this QR code.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
          <img src={setup.qrCode} alt="MFA QR Code" style={{ width: '180px', height: '180px', borderRadius: '0.75rem', background: 'white', padding: '10px' }} />
        </div>
        <details style={{ marginBottom: '1.25rem' }}>
          <summary style={{ color: '#64748b', fontSize: '0.8rem', cursor: 'pointer' }}>Can't scan? Enter key manually</summary>
          <code style={{ color: '#a5b4fc', fontSize: '0.8rem', background: '#0f172a', padding: '0.5rem 0.75rem', borderRadius: '0.375rem', display: 'block', letterSpacing: '0.15em', wordBreak: 'break-all', marginTop: '0.5rem' }}>
            {setup.secret}
          </code>
        </details>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => setStep('verify')}
            style={{ background: '#6366f1', color: 'white', border: 'none', padding: '0.65rem 1.5rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}
          >
            I've scanned it →
          </button>
          <button onClick={reset} style={{ background: 'transparent', border: '1px solid #334155', color: '#64748b', padding: '0.65rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px', marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Two-Factor Authentication</h2>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>Add an extra layer of security to your account.</p>
        </div>
        <span style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
          Not enabled
        </span>
      </div>
      {err && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '0.6rem 0.875rem', borderRadius: '0.375rem', fontSize: '0.875rem', marginTop: '1rem' }}>
          {err}
        </div>
      )}
      <button
        onClick={() => enrollMutation.mutate()}
        disabled={enrollMutation.isPending}
        style={{ marginTop: '1.25rem', background: '#6366f1', color: 'white', border: 'none', padding: '0.65rem 1.5rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}
      >
        {enrollMutation.isPending ? 'Loading…' : 'Enable MFA →'}
      </button>
    </div>
  )
}

// ─── Theme Colors Section ────────────────────────────────────────────────────
type Theme = { accent: string; text: string; background: string; muted: string; surface: string }

const DEFAULT_THEME: Theme = { accent: '#ff4829', text: '#171412', background: '#f6f4f0', muted: '#77716e', surface: '#efe9df' }

const THEME_FIELDS: { key: keyof Theme; label: string; hint: string }[] = [
  { key: 'accent', label: 'Accent', hint: 'Buttons, links, first name' },
  { key: 'text', label: 'Text', hint: 'Headings and body text' },
  { key: 'background', label: 'Background', hint: 'Page background' },
  { key: 'muted', label: 'Muted text', hint: 'Secondary text' },
  { key: 'surface', label: 'Surface', hint: 'Cards and panels' },
]

function ThemeSection() {
  const qc = useQueryClient()
  const { data: saved } = useQuery({
    queryKey: ['settings-theme'],
    queryFn: () => api.get<{ data: Theme }>('/settings/theme').then(r => r.data.data),
  })
  const [draft, setDraft] = useState<Theme | null>(null)
  const theme = draft ?? saved ?? DEFAULT_THEME

  const saveMutation = useMutation({
    mutationFn: (t: Theme) => api.put('/settings/theme', t),
    onSuccess: () => { setDraft(null); qc.invalidateQueries({ queryKey: ['settings-theme'] }) },
  })

  const set = (key: keyof Theme, value: string) => setDraft({ ...theme, [key]: value })
  const valid = Object.values(theme).every(v => /^#[0-9a-fA-F]{6}$/.test(v))

  return (
    <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px', marginTop: '1.5rem' }}>
      <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Website Colors</h2>
      <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>Applies to the whole website.</p>

      {/* Live preview */}
      <div style={{ background: theme.background, borderRadius: '0.5rem', padding: '1rem 1.25rem', marginBottom: '1.25rem', border: '1px solid #334155' }}>
        <div style={{ fontWeight: 900, fontSize: '1.6rem', lineHeight: 1, color: theme.accent, letterSpacing: '-0.02em' }}>MOHAMED</div>
        <div style={{ fontWeight: 900, fontSize: '1.6rem', lineHeight: 1, color: theme.text, letterSpacing: '-0.02em' }}>GHABOUR</div>
        <p style={{ color: theme.muted, fontSize: '0.8rem', margin: '0.6rem 0' }}>I design and build fast, secure web products.</p>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ background: theme.accent, color: '#fff', padding: '0.3rem 0.8rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>Contact</span>
          <span style={{ background: theme.surface, color: theme.text, padding: '0.3rem 0.8rem', borderRadius: '0.375rem', fontSize: '0.75rem' }}>Card</span>
        </div>
      </div>

      {THEME_FIELDS.map(f => (
        <div key={f.key} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(theme[f.key]) ? theme[f.key] : '#000000'}
            onChange={e => set(f.key, e.target.value)}
            style={{ width: '40px', height: '40px', border: 'none', borderRadius: '0.375rem', background: 'transparent', cursor: 'pointer', padding: 0 }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ color: '#e2e8f0', fontSize: '0.875rem', fontWeight: 600 }}>{f.label}</div>
            <div style={{ color: '#64748b', fontSize: '0.75rem' }}>{f.hint}</div>
          </div>
          <input
            value={theme[f.key]}
            onChange={e => set(f.key, e.target.value.trim())}
            maxLength={7}
            style={{ width: '90px', padding: '0.45rem 0.6rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.375rem', color: '#f1f5f9', fontFamily: 'monospace', fontSize: '0.85rem' }}
          />
        </div>
      ))}

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', alignItems: 'center' }}>
        <button
          onClick={() => saveMutation.mutate(theme)}
          disabled={!draft || !valid || saveMutation.isPending}
          style={{ background: draft && valid ? '#6366f1' : '#1e3a5f', color: draft && valid ? 'white' : '#475569', border: 'none', padding: '0.6rem 1.25rem', borderRadius: '0.5rem', cursor: draft && valid ? 'pointer' : 'not-allowed', fontSize: '0.875rem', fontWeight: 600 }}
        >
          {saveMutation.isPending ? 'Saving…' : 'Save colors'}
        </button>
        <button
          onClick={() => setDraft(DEFAULT_THEME)}
          style={{ background: 'transparent', border: '1px solid #334155', color: '#94a3b8', padding: '0.6rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}
        >
          Reset to default
        </button>
        {!valid && <span style={{ color: '#f87171', fontSize: '0.8rem' }}>Use hex like #ff4829</span>}
        {saveMutation.isSuccess && !draft && <span style={{ color: '#4ade80', fontSize: '0.8rem' }}>Saved — live within a minute.</span>}
      </div>
    </div>
  )
}

// ─── Hero Portrait Section ───────────────────────────────────────────────────

// The hero is designed around a waist-up cut-out (demo is 1072x1336); trim transparent edges, crop, shrink, encode WebP
const PORTRAIT_RATIO = 1336 / 1072
const PORTRAIT_MAX_W = 1100

function preparePortrait(img: HTMLImageElement, cropWaist: boolean) {
  const src = document.createElement('canvas')
  src.width = img.naturalWidth
  src.height = img.naturalHeight
  const sctx = src.getContext('2d', { willReadFrequently: true })!
  sctx.drawImage(img, 0, 0)

  const { data, width: W, height: H } = sctx.getImageData(0, 0, src.width, src.height)
  let minX = W, minY = H, maxX = -1, maxY = -1
  const step = 2
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3]! > 16) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) { minX = 0; minY = 0; maxX = W - 1; maxY = H - 1 }

  const cw = maxX - minX + 1
  let ch = maxY - minY + 1
  if (cropWaist) ch = Math.min(ch, Math.round(cw * PORTRAIT_RATIO))

  const scale = Math.min(1, PORTRAIT_MAX_W / cw)
  const width = Math.round(cw * scale)
  const height = Math.round(ch * scale)
  const out = document.createElement('canvas')
  out.width = width
  out.height = height
  const octx = out.getContext('2d')!
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(src, minX, minY, cw, ch, 0, 0, width, height)

  const blob = new Promise<Blob | null>(resolve => out.toBlob(resolve, 'image/webp', 0.85))
  return { blob, width, height }
}

function HeroPortraitSection() {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<Blob | null>(null)
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [cropWaist, setCropWaist] = useState(true)
  const [source, setSource] = useState<HTMLImageElement | null>(null)

  const process = (img: HTMLImageElement, waist: boolean) => {
    const { blob, width, height } = preparePortrait(img, waist)
    blob.then(b => {
      if (!b) { setErr('Could not process this image.'); return }
      setDims({ width, height }); setFile(b); setPreview(URL.createObjectURL(b))
    })
  }

  const { data: current } = useQuery({
    queryKey: ['settings-hero'],
    queryFn: () => api.get<{ data: { portrait: { path: string; width: number; height: number } | null } }>('/settings/hero').then(r => r.data.data.portrait),
  })

  const uploadMutation = useMutation({
    mutationFn: () => api.put(`/settings/hero/portrait?width=${dims!.width}&height=${dims!.height}`, file, { headers: { 'Content-Type': 'image/webp' } }),
    onSuccess: () => { setFile(null); setPreview(null); setErr(null); qc.invalidateQueries({ queryKey: ['settings-hero'] }) },
    onError: (e: unknown) => setErr((e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? 'Upload failed'),
  })

  const onPick = (f: File | undefined) => {
    setErr(null)
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(f.type)) { setErr('Use a JPG, PNG, WebP or AVIF image.'); return }
    if (f.size > 25 * 1024 * 1024) { setErr('Image must be under 25MB.'); return }
    const img = new Image()
    img.onload = () => { setSource(img); process(img, cropWaist) }
    img.onerror = () => setErr('Could not read this image.')
    img.src = URL.createObjectURL(f)
  }

  const toggleCrop = (v: boolean) => { setCropWaist(v); if (source) process(source, v) }

  const shown = preview ?? (current ? current.path : null)

  return (
    <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px', marginTop: '1.5rem' }}>
      <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Homepage Portrait</h2>
      <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1rem' }}>
        Shown in the website hero. Best: a cut-out photo with a transparent background (PNG/WebP), cropped at the waist.
      </p>
      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start' }}>
        <div style={{ width: '140px', height: '175px', borderRadius: '0.5rem', background: '#0f172a', border: '1px dashed #334155', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
          {shown ? <img src={shown} alt="Portrait preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span style={{ color: '#475569', fontSize: '0.75rem' }}>No image</span>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" style={{ display: 'none' }} onChange={e => onPick(e.target.files?.[0])} />
          <button onClick={() => fileRef.current?.click()} style={{ background: 'transparent', border: '1px solid #334155', color: '#cbd5e1', padding: '0.55rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
            Choose image…
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', fontSize: '0.8rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={cropWaist} onChange={e => toggleCrop(e.target.checked)} />
            Crop at waist (recommended)
          </label>
          {file && dims && <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{dims.width}×{dims.height} · {Math.round(file.size / 1024)} KB</span>}
          {file && (
            <button onClick={() => uploadMutation.mutate()} disabled={uploadMutation.isPending} style={{ background: '#6366f1', color: 'white', border: 'none', padding: '0.55rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>
              {uploadMutation.isPending ? 'Uploading…' : 'Save portrait'}
            </button>
          )}
          {uploadMutation.isSuccess && !file && <span style={{ color: '#4ade80', fontSize: '0.8rem' }}>Saved — live on the site within a minute.</span>}
          {err && <span style={{ color: '#f87171', fontSize: '0.8rem' }}>{err}</span>}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const qc = useQueryClient()

  const { data: social, isLoading } = useQuery({
    queryKey: ['settings-social'],
    queryFn: () => api.get<{ data: SocialLinks }>('/settings/social').then((r) => r.data.data),
  })

  const [form, setForm] = useState<SocialLinks>({})

  const updateMutation = useMutation({
    mutationFn: (links: SocialLinks) => api.put('/settings/social', links),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings-social'] }),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  const links = social ?? {}
  const fields = ['github', 'linkedin', 'twitter', 'instagram', 'youtube']

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Settings</h1>

      <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', maxWidth: '600px' }}>
        <h2 style={{ color: '#94a3b8', fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Social Links</h2>
        {fields.map((field) => (
          <div key={field} style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.4rem', textTransform: 'capitalize' }}>{field}</label>
            <input
              type="url"
              defaultValue={links[field] ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
              placeholder={`https://${field}.com/username`}
              style={{ width: '100%', padding: '0.625rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.375rem', color: '#f1f5f9', boxSizing: 'border-box', fontSize: '0.875rem' }}
            />
          </div>
        ))}
        <button
          onClick={() => updateMutation.mutate({ ...links, ...form })}
          disabled={updateMutation.isPending}
          style={{ background: '#6366f1', color: 'white', border: 'none', padding: '0.6rem 1.25rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}
        >
          {updateMutation.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>

      <ThemeSection />
      <HeroPortraitSection />
      <MfaSection />
    </div>
  )
}
