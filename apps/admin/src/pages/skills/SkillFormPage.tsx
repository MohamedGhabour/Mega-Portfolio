import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { skillsApi } from '../../lib/api'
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

export default function SkillFormPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [nameEn, setNameEn] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [categoryEn, setCategoryEn] = useState('')
  const [categoryAr, setCategoryAr] = useState('')
  const [proficiency, setProficiency] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [iconUrl, setIconUrl] = useState('')
  const [yearsOfExperience, setYearsOfExperience] = useState('')
  const [order, setOrder] = useState('0')

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    skillsApi.get(id!).then((s) => {
      setNameEn(s.name.en)
      setNameAr(s.name.ar)
      setCategoryEn(s.category.en)
      setCategoryAr(s.category.ar)
      setProficiency(s.proficiency)
      setIconUrl(s.iconUrl ?? '')
      setYearsOfExperience(s.yearsOfExperience?.toString() ?? '')
      setOrder(s.order.toString())
    }).catch((e: unknown) => setError(String(e))).finally(() => setLoading(false))
  }, [id, isEdit])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const dto = {
      name: { en: nameEn, ar: nameAr },
      category: { en: categoryEn, ar: categoryAr },
      proficiency,
      iconUrl: iconUrl || undefined,
      yearsOfExperience: yearsOfExperience ? parseFloat(yearsOfExperience) : undefined,
      order: parseInt(order, 10) || 0,
    }
    try {
      if (isEdit) {
        await skillsApi.update(id!, dto)
      } else {
        await skillsApi.create(dto)
      }
      navigate('/skills')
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
        <h1 style={{ fontSize: '1.5rem' }}>{isEdit ? 'Edit Skill' : 'New Skill'}</h1>
        <button onClick={() => navigate('/skills')} style={btnStyle('ghost')}>← Back</button>
      </div>

      {error && <div style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

      <form onSubmit={(e) => { void handleSubmit(e) }}>
        <FormSection title="Skill Name">
          <LocalizedField label="Name" enValue={nameEn} arValue={nameAr} onEnChange={setNameEn} onArChange={setNameAr} required />
        </FormSection>

        <FormSection title="Category">
          <LocalizedField label="Category" enValue={categoryEn} arValue={categoryAr} onEnChange={setCategoryEn} onArChange={setCategoryAr} required />
        </FormSection>

        <FormSection title="Details">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Proficiency (1–5)</label>
              <select value={proficiency} onChange={(e) => setProficiency(parseInt(e.target.value, 10) as 1 | 2 | 3 | 4 | 5)} style={{ ...inputStyle, appearance: 'none' }}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Years of experience</label>
              <input value={yearsOfExperience} onChange={(e: ChangeEvent<HTMLInputElement>) => setYearsOfExperience(e.target.value)} style={inputStyle} type="number" min="0" step="0.5" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Sort order</label>
              <input value={order} onChange={(e: ChangeEvent<HTMLInputElement>) => setOrder(e.target.value)} style={inputStyle} type="number" min="0" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Icon URL</label>
              <input value={iconUrl} onChange={(e: ChangeEvent<HTMLInputElement>) => setIconUrl(e.target.value)} style={inputStyle} placeholder="https://cdn.svgl.app/…" />
            </div>
          </div>
        </FormSection>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => navigate('/skills')} style={btnStyle('ghost')}>Cancel</button>
          <button type="submit" disabled={saving || !nameEn || !categoryEn} style={{ ...btnStyle('primary'), opacity: saving || !nameEn || !categoryEn ? 0.6 : 1 }}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Skill'}
          </button>
        </div>
      </form>
    </div>
  )
}
