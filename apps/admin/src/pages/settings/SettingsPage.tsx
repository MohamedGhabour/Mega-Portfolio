import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../lib/api'
import type { SocialLinks } from '@mega/types'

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
    </div>
  )
}
