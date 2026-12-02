import type { ChangeEvent } from 'react'

interface LocalizedFieldProps {
  label: string
  enValue: string
  arValue: string
  onEnChange: (v: string) => void
  onArChange: (v: string) => void
  multiline?: boolean
  required?: boolean
}

const inputStyle = {
  width: '100%',
  background: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '0.375rem',
  color: '#f1f5f9',
  padding: '0.5rem 0.75rem',
  fontSize: '0.875rem',
  boxSizing: 'border-box' as const,
}

const labelStyle = { display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }

export default function LocalizedField({ label, enValue, arValue, onEnChange, onArChange, multiline, required }: LocalizedFieldProps) {
  const change = (setter: (v: string) => void) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setter(e.target.value)
  return (
    <div style={{ marginBottom: '1rem' }}>
      <div style={{ color: '#cbd5e1', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>
        {label}{required && <span style={{ color: '#f87171', marginLeft: '0.25rem' }}>*</span>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div>
          <label style={labelStyle}>English</label>
          {multiline
            ? <textarea value={enValue} onChange={change(onEnChange)} rows={4} style={{ ...inputStyle, resize: 'vertical' }} />
            : <input value={enValue} onChange={change(onEnChange)} style={inputStyle} />}
        </div>
        <div>
          <label style={{ ...labelStyle, direction: 'rtl' }}>العربية</label>
          {multiline
            ? <textarea value={arValue} onChange={change(onArChange)} rows={4} dir="rtl" style={{ ...inputStyle, resize: 'vertical' }} />
            : <input value={arValue} onChange={change(onArChange)} dir="rtl" style={inputStyle} />}
        </div>
      </div>
    </div>
  )
}
