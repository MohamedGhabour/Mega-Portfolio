import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

function OtpInput({ value, onChange, onComplete }: {
  value: string
  onChange: (v: string) => void
  onComplete: (code: string) => void
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const digits = value.padEnd(6, '').split('').slice(0, 6)

  const focus = (i: number) => inputs.current[i]?.focus()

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
      const next = digits.map((d, idx) => (idx === i ? '' : d)).join('')
      onChange(next)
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
    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', margin: '1.5rem 0' }}>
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
          autoFocus={i === 0}
          style={{
            width: '44px',
            height: '52px',
            textAlign: 'center',
            fontSize: '1.4rem',
            fontWeight: '600',
            background: '#0f172a',
            border: `2px solid ${digits[i] ? '#6366f1' : '#334155'}`,
            borderRadius: '0.5rem',
            color: '#f1f5f9',
            outline: 'none',
            transition: 'border-color 0.15s',
            caretColor: 'transparent',
          }}
        />
      ))}
    </div>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { loginStep1, loginStep2, loading, error } = useAuth()

  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tempToken, setTempToken] = useState('')
  const [mfaEnrolled, setMfaEnrolled] = useState(false)
  const [totpCode, setTotpCode] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const result = await loginStep1(email, password)
      setTempToken(result.tempToken)
      setMfaEnrolled(result.mfaEnrolled)
      if (!result.mfaEnrolled) {
        // Skip MFA step — backend allows first login without enrollment
        await doMfaSubmit(result.tempToken, '000000')
      } else {
        setStep('mfa')
      }
    } catch {}
  }

  const doMfaSubmit = async (token: string, code: string) => {
    if (submitting) return
    setSubmitting(true)
    try {
      await loginStep2(token, code)
      navigate('/', { replace: true })
    } catch {
      setTotpCode('')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOtpComplete = (code: string) => {
    doMfaSubmit(tempToken, code)
  }

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (totpCode.length === 6) doMfaSubmit(tempToken, totpCode)
  }

  const isLoading = loading || submitting

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#0f172a' }}>
      <div style={{ background: '#1e293b', padding: '2.5rem', borderRadius: '1rem', width: '100%', maxWidth: '420px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>

        {/* Logo area */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: '48px', height: '48px', background: '#6366f1', borderRadius: '12px', margin: '0 auto 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h1 style={{ color: '#f1f5f9', fontSize: '1.5rem', fontWeight: '700', margin: 0 }}>Admin Panel</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            {step === 'credentials' ? 'Sign in to your account' : 'Two-factor authentication'}
          </p>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleCredentials}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: '500', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                style={{ width: '100%', padding: '0.7rem 0.875rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.5rem', color: '#f1f5f9', boxSizing: 'border-box', fontSize: '0.9rem', outline: 'none' }}
              />
            </div>
            <div style={{ marginBottom: '1.75rem' }}>
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: '500', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                style={{ width: '100%', padding: '0.7rem 0.875rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.5rem', color: '#f1f5f9', boxSizing: 'border-box', fontSize: '0.9rem', outline: 'none' }}
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              style={{ width: '100%', padding: '0.8rem', background: isLoading ? '#4338ca' : '#6366f1', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: isLoading ? 'not-allowed' : 'pointer', fontSize: '0.95rem', fontWeight: '600', transition: 'background 0.15s' }}
            >
              {isLoading ? 'Signing in…' : 'Continue →'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleMfaSubmit}>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', margin: '0 0 0.5rem' }}>
              Enter the 6-digit code from your authenticator app.
            </p>

            <OtpInput
              value={totpCode}
              onChange={setTotpCode}
              onComplete={handleOtpComplete}
            />

            <button
              type="submit"
              disabled={isLoading || totpCode.length < 6}
              style={{ width: '100%', padding: '0.8rem', background: totpCode.length === 6 && !isLoading ? '#6366f1' : '#1e3a5f', color: totpCode.length === 6 ? 'white' : '#475569', border: 'none', borderRadius: '0.5rem', cursor: totpCode.length === 6 && !isLoading ? 'pointer' : 'not-allowed', fontSize: '0.95rem', fontWeight: '600', transition: 'all 0.15s' }}
            >
              {isLoading ? 'Verifying…' : 'Verify'}
            </button>
            <button
              type="button"
              onClick={() => { setStep('credentials'); setTotpCode('') }}
              style={{ width: '100%', padding: '0.7rem', marginTop: '0.75rem', background: 'transparent', color: '#64748b', border: '1px solid #1e3a5f', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}
            >
              ← Back
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
