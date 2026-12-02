import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { blogApi } from '../../lib/api'
import LocalizedField from '../../components/ui/LocalizedField'
import FormSection from '../../components/ui/FormSection'

function renderMarkdown(md: string): string {
  if (!md) return '<em style="color:#475569">Nothing to preview.</em>'
  let html = md
    // Escape HTML entities first
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    // Fenced code blocks
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre style="background:#0f172a;border:1px solid #334155;padding:0.75rem;border-radius:0.375rem;overflow-x:auto;font-size:0.8125rem;line-height:1.5"><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code style="background:#1e293b;padding:0.1em 0.4em;border-radius:0.25rem;font-size:0.875em">$1</code>')
    // Headers
    .replace(/^#### (.+)$/gm, '<h4 style="font-size:1rem;font-weight:600;margin:1rem 0 0.25rem">$1</h4>')
    .replace(/^### (.+)$/gm, '<h3 style="font-size:1.125rem;font-weight:700;margin:1.25rem 0 0.5rem">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 style="font-size:1.25rem;font-weight:700;margin:1.5rem 0 0.5rem">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 style="font-size:1.5rem;font-weight:700;margin:1.5rem 0 0.75rem">$1</h1>')
    // Bold + italic
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#818cf8;text-decoration:underline" target="_blank" rel="noopener">$1</a>')
    // Unordered lists
    .replace(/^[*-] (.+)$/gm, '<li style="margin:0.25rem 0 0.25rem 1.25rem;list-style:disc">$1</li>')
    // Ordered lists
    .replace(/^\d+\. (.+)$/gm, '<li style="margin:0.25rem 0 0.25rem 1.25rem;list-style:decimal">$1</li>')
    // Blockquotes
    .replace(/^&gt; (.+)$/gm, '<blockquote style="border-left:3px solid #6366f1;padding:0.25rem 0.75rem;color:#94a3b8;margin:0.75rem 0">$1</blockquote>')
    // Horizontal rules
    .replace(/^---+$/gm, '<hr style="border-color:#334155;margin:1rem 0">')
    // Double newline → paragraph breaks
    .replace(/\n{2,}/g, '</p><p style="margin:0.75rem 0">')
  return `<p style="margin:0.75rem 0">${html}</p>`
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

const btnStyle = (variant: 'primary' | 'ghost') => ({
  background: variant === 'primary' ? '#6366f1' : 'none',
  border: variant === 'primary' ? 'none' : '1px solid #334155',
  color: variant === 'primary' ? 'white' : '#94a3b8',
  padding: '0.5rem 1.25rem',
  borderRadius: '0.5rem',
  cursor: 'pointer',
  fontSize: '0.875rem',
})

export default function BlogFormPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [previewLang, setPreviewLang] = useState<'en' | 'ar' | null>(null)

  const [titleEn, setTitleEn] = useState('')
  const [titleAr, setTitleAr] = useState('')
  const [summaryEn, setSummaryEn] = useState('')
  const [summaryAr, setSummaryAr] = useState('')
  const [contentEn, setContentEn] = useState('')
  const [contentAr, setContentAr] = useState('')
  const [tags, setTags] = useState('')
  const [slug, setSlug] = useState('')
  const [readingTime, setReadingTime] = useState('')
  const [status, setStatus] = useState<'draft' | 'published'>('draft')

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    blogApi.get(id!).then((p) => {
      setTitleEn(p.title.en)
      setTitleAr(p.title.ar)
      setSummaryEn(p.summary?.en ?? '')
      setSummaryAr(p.summary?.ar ?? '')
      setContentEn(p.content?.en ?? '')
      setContentAr(p.content?.ar ?? '')
      setTags(p.tags?.join(', ') ?? '')
      setSlug(p.slug)
      setReadingTime(p.readingTime?.toString() ?? '')
      setStatus(p.status)
    }).catch((e: unknown) => setError(String(e))).finally(() => setLoading(false))
  }, [id, isEdit])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const dto = {
      title: { en: titleEn, ar: titleAr },
      summary: summaryEn ? { en: summaryEn, ar: summaryAr } : undefined,
      content: contentEn ? { en: contentEn, ar: contentAr } : undefined,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      slug: slug || undefined,
      readingTime: readingTime ? parseInt(readingTime, 10) : undefined,
      status,
    }
    try {
      if (isEdit) {
        await blogApi.update(id!, dto)
      } else {
        await blogApi.create(dto)
      }
      navigate('/blog')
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
        <h1 style={{ fontSize: '1.5rem' }}>{isEdit ? 'Edit Post' : 'New Blog Post'}</h1>
        <button onClick={() => navigate('/blog')} style={btnStyle('ghost')}>← Back</button>
      </div>

      {error && <div style={{ background: '#7f1d1d', color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

      <form onSubmit={(e) => { void handleSubmit(e) }}>
        <FormSection title="Title">
          <LocalizedField label="Title" enValue={titleEn} arValue={titleAr} onEnChange={setTitleEn} onArChange={setTitleAr} required />
        </FormSection>

        <FormSection title="Summary">
          <LocalizedField label="Summary / excerpt" enValue={summaryEn} arValue={summaryAr} onEnChange={setSummaryEn} onArChange={setSummaryAr} multiline />
        </FormSection>

        <FormSection title="Content">
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.75rem', alignSelf: 'center' }}>Preview:</span>
            {(['en', 'ar'] as const).map((lang) => (
              <button key={lang} type="button" onClick={() => setPreviewLang(previewLang === lang ? null : lang)}
                style={{ ...btnStyle(previewLang === lang ? 'primary' : 'ghost'), padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
          {previewLang ? (
            <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '0.375rem', padding: '1rem', minHeight: '12rem', color: '#f1f5f9', fontSize: '0.875rem', lineHeight: '1.6' }}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(previewLang === 'en' ? contentEn : contentAr) }} />
          ) : (
            <LocalizedField label="Full content (Markdown)" enValue={contentEn} arValue={contentAr} onEnChange={setContentEn} onArChange={setContentAr} multiline />
          )}
        </FormSection>

        <FormSection title="Metadata">
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Tags (comma-separated)</label>
            <input value={tags} onChange={(e: ChangeEvent<HTMLInputElement>) => setTags(e.target.value)} style={inputStyle} placeholder="react, typescript, tutorial" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Slug (auto-generated if empty)</label>
              <input value={slug} onChange={(e: ChangeEvent<HTMLInputElement>) => setSlug(e.target.value)} style={inputStyle} placeholder="my-post" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Reading Time (minutes)</label>
              <input value={readingTime} onChange={(e: ChangeEvent<HTMLInputElement>) => setReadingTime(e.target.value)} style={inputStyle} type="number" min="1" placeholder="5" />
            </div>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published')} style={{ ...inputStyle, appearance: 'none' }}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>
        </FormSection>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => navigate('/blog')} style={btnStyle('ghost')}>Cancel</button>
          <button type="submit" disabled={saving || !titleEn} style={{ ...btnStyle('primary'), opacity: saving || !titleEn ? 0.6 : 1 }}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Post'}
          </button>
        </div>
      </form>
    </div>
  )
}
