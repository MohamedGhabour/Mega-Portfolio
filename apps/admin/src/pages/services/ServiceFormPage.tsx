import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { servicesApi } from '../../lib/api'
import LocalizedField from '../../components/ui/LocalizedField'
import FormSection from '../../components/ui/FormSection'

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

const btnStyle = (variant: 'primary' | 'ghost') => ({
  background: variant === 'primary' ? '#6366f1' : 'none',
  border: variant === 'primary' ? 'none' : '1px solid #334155',
  color: variant === 'primary' ? 'white' : '#94a3b8',
  padding: '0.5rem 1.25rem',
  borderRadius: '0.5rem',
  cursor: 'pointer',
  fontSize: '0.875rem',
})

export default function ServiceFormPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [titleEn, setTitleEn] = useState('')
  const [titleAr, setTitleAr] = useState('')
  const [descEn, setDescEn] = useState('')
  const [descAr, setDescAr] = useState('')
  const [priceEn, setPriceEn] = useState('')
  const [priceAr, setPriceAr] = useState('')
  const [duration, setDuration] = useState('')
  const [bookingEnabled, setBookingEnabled] = useState(false)
  const [order, setOrder] = useState('0')

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    servicesApi.get(id!).then((s) => {
      setTitleEn(s.title.en)
      setTitleAr(s.title.ar)
      setDescEn(s.description?.en ?? '')
      setDescAr(s.description?.ar ?? '')
      setPriceEn(s.priceRange?.en ?? '')
      setPriceAr(s.priceRange?.ar ?? '')
      setDuration(s.duration ?? '')
      setBookingEnabled(s.bookingEnabled)
      setOrder(s.order.toString())
    }).catch((e: unknown) => setError(String(e))).finally(() => setLoading(false))
  }, [id, isEdit])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const dto = {
      title: { en: titleEn, ar: titleAr },
      description: descEn ? { en: descEn, ar: descAr } : undefined,
      priceRange: priceEn ? { en: priceEn, ar: priceAr } : undefined,
      duration: duration || undefined,
      bookingEnabled,
      order: parseInt(order, 10) || 0,
    }
    try {
      if (isEdit) {
        await servicesApi.update(id!, dto)
      } else {
        await servicesApi.create(dto)
      }
      navigate('/services')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>{isEdit ? 'Edit Service' : 'New Service'}</h1>
        <button onClick={() => navigate('/services')} style={btnStyle('ghost')}>← Back</button>
      </div>

      {error && <div style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

      <form onSubmit={(e) => { void handleSubmit(e) }}>
        <FormSection title="Title">
          <LocalizedField label="Service title" enValue={titleEn} arValue={titleAr} onEnChange={setTitleEn} onArChange={setTitleAr} required />
        </FormSection>

        <FormSection title="Description">
          <LocalizedField label="Description" enValue={descEn} arValue={descAr} onEnChange={setDescEn} onArChange={setDescAr} multiline />
        </FormSection>

        <FormSection title="Pricing & Details">
          <LocalizedField label="Price range" enValue={priceEn} arValue={priceAr} onEnChange={setPriceEn} onArChange={setPriceAr} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Duration</label>
              <input value={duration} onChange={(e: ChangeEvent<HTMLInputElement>) => setDuration(e.target.value)} style={inputStyle} placeholder="e.g. 1–2 weeks" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Sort order</label>
              <input value={order} onChange={(e: ChangeEvent<HTMLInputElement>) => setOrder(e.target.value)} style={inputStyle} type="number" min="0" />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '0.1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: '#cbd5e1', fontSize: '0.875rem' }}>
                <input type="checkbox" checked={bookingEnabled} onChange={(e) => setBookingEnabled(e.target.checked)} style={{ width: '1rem', height: '1rem', accentColor: '#6366f1' }} />
                Booking enabled
              </label>
            </div>
          </div>
        </FormSection>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => navigate('/services')} style={btnStyle('ghost')}>Cancel</button>
          <button type="submit" disabled={saving || !titleEn} style={{ ...btnStyle('primary'), opacity: saving || !titleEn ? 0.6 : 1 }}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Service'}
          </button>
        </div>
      </form>
    </div>
  )
}
