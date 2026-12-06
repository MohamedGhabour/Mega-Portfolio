import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { api } from '../../lib/api'
import {
  loadImage, findTrim, hasTransparency, renderLogo, renderIcon, renderShare, renderPortrait,
  portraitDefaultLength, formatBytes, type Trim, type Rendered,
} from '../../lib/image-tools'

export type SiteImageSlot = 'logo' | 'share' | 'portrait'
export type SiteImageMeta = { path: string; width: number; height: number; size: number; mimeType: string; updatedAt: string }

const SPECS: Record<SiteImageSlot, { title: string; usedFor: string; best: string; output: string; box: { w: number; h: number } }> = {
  logo: {
    title: 'Logo',
    usedFor: 'Site header, homepage navbar and the browser tab icon.',
    best: 'PNG or SVG export with a transparent background, wide format, at least 400px wide.',
    output: 'WebP · trimmed · up to 200px tall + 512×512 tab icon',
    box: { w: 260, h: 110 },
  },
  share: {
    title: 'Share image',
    usedFor: 'The preview card when the link is shared on WhatsApp, Facebook, LinkedIn, X.',
    best: 'Landscape image, at least 1200×630. Keep text and faces away from the edges.',
    output: 'JPEG · exactly 1200×630 (works on every platform)',
    box: { w: 260, h: 137 },
  },
  portrait: {
    title: 'Homepage portrait',
    usedFor: 'The cut-out photo in the homepage hero.',
    best: 'Cut-out with a transparent background (PNG/WebP), at least 1100px wide.',
    output: 'WebP · trimmed · waist-up · up to 1100px wide',
    box: { w: 170, h: 212 },
  },
}

type Editing = { img: HTMLImageElement; trim: Trim; transparent: boolean }

const btn = (kind: 'primary' | 'ghost' | 'danger' = 'ghost'): CSSProperties => ({
  background: kind === 'primary' ? '#6366f1' : 'transparent',
  color: kind === 'primary' ? 'white' : kind === 'danger' ? '#f87171' : '#cbd5e1',
  border: kind === 'primary' ? 'none' : `1px solid ${kind === 'danger' ? 'rgba(248,113,113,0.4)' : '#334155'}`,
  padding: '0.5rem 0.9rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: kind === 'primary' ? 600 : 500,
})

const checker: CSSProperties = {
  backgroundColor: '#f6f4f0',
  backgroundImage: 'linear-gradient(45deg,#e7e3dc 25%,transparent 25%),linear-gradient(-45deg,#e7e3dc 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e7e3dc 75%),linear-gradient(-45deg,transparent 75%,#e7e3dc 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0,0 8px,8px -8px,-8px 0',
}

function Slider({ label, value, min, max, step = 1, suffix = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (v: number) => void }) {
  return (
    <label style={{ display: 'block' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cbd5e1', fontSize: '0.78rem', marginBottom: '0.2rem' }}>
        <span>{label}</span><span style={{ color: '#64748b' }}>{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} style={{ width: '100%' }} />
    </label>
  )
}

const errorText = (e: unknown) =>
  (e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? (e as Error)?.message ?? 'Something went wrong'

export function SiteImageCard({ slot, current, onChanged }: { slot: SiteImageSlot; current: SiteImageMeta | null; onChanged: () => void }) {
  const spec = SPECS[slot]
  const fileRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [result, setResult] = useState<(Rendered & { url: string }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  // Per-slot edit controls
  const [lengthPct, setLengthPct] = useState(100)
  const [zoom, setZoom] = useState(1)
  const [focusX, setFocusX] = useState(50)
  const [focusY, setFocusY] = useState(50)
  const [fill, setFill] = useState('#ffffff')

  useEffect(() => {
    if (!editing) return
    let cancelled = false
    setBusy(true)
    const t = setTimeout(() => {
      const job =
        slot === 'logo' ? renderLogo(editing.img, editing.trim)
        : slot === 'share' ? renderShare(editing.img, zoom, focusX, focusY, fill)
        : renderPortrait(editing.img, editing.trim, lengthPct)
      job
        .then(r => {
          if (cancelled) return
          setResult(prev => { if (prev) URL.revokeObjectURL(prev.url); return { ...r, url: URL.createObjectURL(r.blob) } })
          setErr(null)
        })
        .catch(e => { if (!cancelled) setErr(errorText(e)) })
        .finally(() => { if (!cancelled) setBusy(false) })
    }, 120)
    return () => { cancelled = true; clearTimeout(t) }
  }, [editing, slot, lengthPct, zoom, focusX, focusY, fill])

  const open = async (src: string, fresh: boolean) => {
    setErr(null); setMsg(null); setBusy(true)
    try {
      const img = await loadImage(src)
      const trim = findTrim(img)
      const transparent = hasTransparency(img)
      if (fresh) { setLengthPct(portraitDefaultLength(trim)); setZoom(1); setFocusX(50); setFocusY(50) }
      else { setLengthPct(100); setZoom(1); setFocusX(50); setFocusY(50) }
      setEditing({ img, trim, transparent })
    } catch (e) {
      setErr(errorText(e)); setBusy(false)
    }
  }

  const onPick = (f: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) { setErr('Please choose an image file.'); return }
    if (f.size > 40 * 1024 * 1024) { setErr('Image is too large (max 40MB).'); return }
    void open(URL.createObjectURL(f), true)
  }

  const close = () => {
    if (result) URL.revokeObjectURL(result.url)
    setEditing(null); setResult(null); setBusy(false)
  }

  const upload = (target: string, r: Rendered) =>
    api.put(`/site-images/${target}?width=${r.width}&height=${r.height}`, r.blob, { headers: { 'Content-Type': r.blob.type } })

  const save = async () => {
    if (!result || !editing) return
    setSaving(true); setErr(null)
    try {
      await upload(slot, result)
      if (slot === 'logo') await upload('icon', await renderIcon(editing.img, editing.trim))
      close()
      setMsg('Saved — live on the site within a minute.')
      onChanged()
    } catch (e) {
      setErr(errorText(e))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    const what = slot === 'logo' ? 'the logo (the tab icon is removed too)' : `the ${spec.title.toLowerCase()}`
    if (!window.confirm(`Delete ${what}? This cannot be undone.`)) return
    setErr(null)
    try {
      await api.delete(`/site-images/${slot}`)
      setMsg('Deleted.')
      onChanged()
    } catch (e) {
      setErr(errorText(e))
    }
  }

  const shown = editing ? result?.url ?? null : current?.path ?? null
  const warn =
    editing && slot !== 'share' && !editing.transparent ? 'No transparent background detected — it will show as a rectangle.'
    : editing && slot === 'share' && (editing.img.naturalWidth < 1200 || editing.img.naturalHeight < 630) ? 'Source is smaller than 1200×630 and will look soft.'
    : editing && slot === 'portrait' && editing.trim.w < 700 ? 'Source is small; it may look soft on large screens.'
    : null

  return (
    <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
        <div>
          <h2 style={{ color: '#f1f5f9', fontSize: '1rem', fontWeight: 700, margin: 0 }}>{spec.title}</h2>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', margin: '0.2rem 0 0' }}>{spec.usedFor}</p>
        </div>
        <span style={{
          whiteSpace: 'nowrap', padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700,
          background: editing ? 'rgba(99,102,241,0.15)' : current ? 'rgba(34,197,94,0.12)' : 'rgba(148,163,184,0.12)',
          color: editing ? '#a5b4fc' : current ? '#4ade80' : '#94a3b8',
        }}>
          {editing ? 'EDITING' : current ? 'LIVE' : 'NOT SET'}
        </span>
      </div>

      <div style={{
        ...checker, width: '100%', height: `${spec.box.h}px`, borderRadius: '0.5rem', border: '1px solid #334155',
        display: 'flex', alignItems: slot === 'portrait' ? 'flex-end' : 'center', justifyContent: 'center', overflow: 'hidden',
        opacity: busy ? 0.6 : 1, transition: 'opacity 0.15s',
      }}>
        {shown
          ? <img src={shown} alt={`${spec.title} preview`} style={{ maxWidth: slot === 'logo' ? '85%' : '100%', maxHeight: slot === 'logo' ? '60%' : '100%', objectFit: 'contain' }} />
          : <span style={{ color: '#94a3b8', fontSize: '0.78rem', alignSelf: 'center' }}>{busy ? 'Processing…' : 'No image'}</span>}
      </div>

      <div style={{ color: '#64748b', fontSize: '0.74rem', lineHeight: 1.5 }}>
        {editing && result
          ? <>Output: {result.blob.type === 'image/jpeg' ? 'JPEG' : 'WebP'} · {result.width}×{result.height} · {formatBytes(result.blob.size)}</>
          : current
            ? <>Live: {current.mimeType === 'image/jpeg' ? 'JPEG' : 'WebP'} · {current.width}×{current.height} · {formatBytes(current.size)}</>
            : <><b style={{ color: '#94a3b8' }}>Best source:</b> {spec.best}<br /><b style={{ color: '#94a3b8' }}>Saved as:</b> {spec.output}</>}
      </div>

      {editing && slot === 'portrait' && (
        <div>
          <Slider label="Crop length" value={lengthPct} min={30} max={100} suffix="%" onChange={setLengthPct} />
          <button onClick={() => setLengthPct(portraitDefaultLength(editing.trim))} style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: '0.74rem', padding: 0, cursor: 'pointer' }}>
            Reset to waist-up
          </button>
        </div>
      )}
      {editing && slot === 'share' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <Slider label="Zoom" value={zoom} min={1} max={3} step={0.05} suffix="×" onChange={setZoom} />
          <Slider label="Horizontal position" value={focusX} min={0} max={100} suffix="%" onChange={setFocusX} />
          <Slider label="Vertical position" value={focusY} min={0} max={100} suffix="%" onChange={setFocusY} />
          {editing.transparent && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#cbd5e1', fontSize: '0.78rem' }}>
              <input type="color" value={fill} onChange={e => setFill(e.target.value)} style={{ width: '28px', height: '28px', border: 'none', background: 'transparent', padding: 0 }} />
              Background behind transparent areas
            </label>
          )}
        </div>
      )}

      {warn && <span style={{ color: '#fbbf24', fontSize: '0.76rem' }}>⚠ {warn}</span>}
      {err && <span style={{ color: '#f87171', fontSize: '0.78rem' }}>{err}</span>}
      {msg && !err && !editing && <span style={{ color: '#4ade80', fontSize: '0.78rem' }}>{msg}</span>}

      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => onPick(e.target.files?.[0])} />
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
        {editing ? (
          <>
            <button onClick={() => void save()} disabled={!result || busy || saving} style={{ ...btn('primary'), opacity: !result || busy || saving ? 0.6 : 1 }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button onClick={() => fileRef.current?.click()} disabled={saving} style={btn()}>Choose another</button>
            <button onClick={close} disabled={saving} style={btn()}>Cancel</button>
          </>
        ) : (
          <>
            <button onClick={() => fileRef.current?.click()} disabled={busy} style={btn(current ? 'ghost' : 'primary')}>
              {current ? 'Replace' : 'Upload'}
            </button>
            {current && <button onClick={() => void open(current.path, false)} disabled={busy} style={btn()}>Edit</button>}
            {current && <button onClick={() => void remove()} style={btn('danger')}>Delete</button>}
          </>
        )}
      </div>
    </div>
  )
}
