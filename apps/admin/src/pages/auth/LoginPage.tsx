import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export default function LoginPage() {
  const navigate = useNavigate()
  const { loginStep1, loginStep2, loading, error } = useAuth()

  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tempToken, setTempToken] = useState('')
  const [totpCode, setTotpCode] = useState('')

  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const result = await loginStep1(email, password)
      setTempToken(result.tempToken)
      setStep('mfa')
    } catch {}
  }

  const handleMfa = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await loginStep2(tempToken, totpCode)
      navigate('/', { replace: true })
    } catch {}
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#0f172a' }}>
      <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '0.75rem', width: '100%', maxWidth: '400px' }}>
        <h1 style={{ color: '#f1f5f9', marginBottom: '1.5rem', fontSize: '1.5rem' }}>
          {step === 'credentials' ? 'Admin Login' : 'Enter MFA Code'}
        </h1>

        {error && (
          <div style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleCredentials}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ width: '100%', padding: '0.625rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.375rem', color: '#f1f5f9', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ width: '100%', padding: '0.625rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.375rem', color: '#f1f5f9', boxSizing: 'border-box' }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '0.75rem', background: '#6366f1', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '1rem' }}
            >
              {loading ? 'Signing in…' : 'Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleMfa}>
            <p style={{ color: '#94a3b8', marginBottom: '1rem', fontSize: '0.875rem' }}>
              Enter the 6-digit code from your authenticator app.
            </p>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: '#94a3b8', marginBottom: '0.5rem', fontSize: '0.875rem' }}>TOTP Code</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                required
                autoFocus
                style={{ width: '100%', padding: '0.625rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.375rem', color: '#f1f5f9', boxSizing: 'border-box', letterSpacing: '0.3em', fontSize: '1.25rem' }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '0.75rem', background: '#6366f1', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: loading ? 'not-allowed' : 'pointer', fontSize: '1rem' }}
            >
              {loading ? 'Verifying…' : 'Verify'}
            </button>
            <button
              type="button"
              onClick={() => setStep('credentials')}
              style={{ width: '100%', padding: '0.75rem', marginTop: '0.5rem', background: 'transparent', color: '#94a3b8', border: '1px solid #334155', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}
            >
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
