import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { experienceApi } from '../../lib/api'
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

export default function ExperienceFormPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [company, setCompany] = useState('')
  const [roleEn, setRoleEn] = useState('')
  const [roleAr, setRoleAr] = useState('')
  const [descEn, setDescEn] = useState('')
  const [descAr, setDescAr] = useState('')
  const [technologies, setTechnologies] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [companyUrl, setCompanyUrl] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [order, setOrder] = useState('0')

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    experienceApi.get(id!).then((exp) => {
      setCompany(exp.company)
      setRoleEn(exp.role.en)
      setRoleAr(exp.role.ar)
      setDescEn(exp.description?.en ?? '')
      setDescAr(exp.description?.ar ?? '')
      setTechnologies(exp.technologies?.join(', ') ?? '')
      setStartDate(exp.startDate?.slice(0, 10) ?? '')
      setEndDate(exp.endDate?.slice(0, 10) ?? '')
      setCompanyUrl(exp.companyUrl ?? '')
      setLogoUrl(exp.logoUrl ?? '')
      setOrder(exp.order.toString())
    }).catch((e: unknown) => setError(String(e))).finally(() => setLoading(false))
  }, [id, isEdit])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const dto = {
      company,
      role: { en: roleEn, ar: roleAr },
      description: descEn ? { en: descEn, ar: descAr } : undefined,
      technologies: technologies.split(',').map((t) => t.trim()).filter(Boolean),
      startDate,
      endDate: endDate || undefined,
      companyUrl: companyUrl || undefined,
      logoUrl: logoUrl || undefined,
      order: parseInt(order, 10) || 0,
    }
    try {
      if (isEdit) {
        await experienceApi.update(id!, dto)
      } else {
        await experienceApi.create(dto)
      }
      navigate('/experience')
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
        <h1 style={{ fontSize: '1.5rem' }}>{isEdit ? 'Edit Experience' : 'New Experience'}</h1>
        <button onClick={() => navigate('/experience')} style={btnStyle('ghost')}>← Back</button>
      </div>

      {error && <div style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

      <form onSubmit={(e) => { void handleSubmit(e) }}>
        <FormSection title="Company">
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Company Name <span style={{ color: '#f87171' }}>*</span></label>
            <input value={company} onChange={(e: ChangeEvent<HTMLInputElement>) => setCompany(e.target.value)} style={inputStyle} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Company URL</label>
              <input value={companyUrl} onChange={(e: ChangeEvent<HTMLInputElement>) => setCompanyUrl(e.target.value)} style={inputStyle} type="url" placeholder="https://…" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Logo URL</label>
              <input value={logoUrl} onChange={(e: ChangeEvent<HTMLInputElement>) => setLogoUrl(e.target.value)} style={inputStyle} placeholder="https://…" />
            </div>
          </div>
        </FormSection>

        <FormSection title="Role">
          <LocalizedField label="Job title" enValue={roleEn} arValue={roleAr} onEnChange={setRoleEn} onArChange={setRoleAr} required />
        </FormSection>

        <FormSection title="Description">
          <LocalizedField label="Description" enValue={descEn} arValue={descAr} onEnChange={setDescEn} onArChange={setDescAr} multiline />
        </FormSection>

        <FormSection title="Details">
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Technologies (comma-separated)</label>
            <input value={technologies} onChange={(e: ChangeEvent<HTMLInputElement>) => setTechnologies(e.target.value)} style={inputStyle} placeholder="React, Node.js, AWS" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Start Date <span style={{ color: '#f87171' }}>*</span></label>
              <input value={startDate} onChange={(e: ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)} style={inputStyle} type="date" required />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>End Date (blank = current)</label>
              <input value={endDate} onChange={(e: ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)} style={inputStyle} type="date" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Sort order</label>
              <input value={order} onChange={(e: ChangeEvent<HTMLInputElement>) => setOrder(e.target.value)} style={inputStyle} type="number" min="0" />
            </div>
          </div>
        </FormSection>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => navigate('/experience')} style={btnStyle('ghost')}>Cancel</button>
          <button type="submit" disabled={saving || !company || !roleEn || !startDate} style={{ ...btnStyle('primary'), opacity: saving || !company || !roleEn || !startDate ? 0.6 : 1 }}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Experience'}
          </button>
        </div>
      </form>
    </div>
  )
}
