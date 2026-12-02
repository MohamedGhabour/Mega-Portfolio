import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { IContact, PaginatedResponse } from '@mega/types'

export default function ContactsPage() {
  const qc = useQueryClient()
  const [status, setStatus] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['contacts', status],
    queryFn: () => api.get<PaginatedResponse<IContact>>(`/contact?limit=50${status ? `&status=${status}` : ''}`).then((r) => r.data),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status: s }: { id: string; status: string }) => api.patch(`/contact/${id}`, { status: s }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  const statusColor: Record<string, string> = { unread: '#fbbf24', read: '#94a3b8', replied: '#86efac', spam: '#fca5a5' }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Contacts</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ background: '#1e293b', border: '1px solid #334155', color: '#f1f5f9', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', fontSize: '0.875rem' }}>
          <option value="">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
          <option value="spam">Spam</option>
        </select>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {data?.data.map((c) => (
          <div key={c.id} style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <div>
                <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{c.name}</span>
                <span style={{ color: '#64748b', marginLeft: '0.5rem', fontSize: '0.875rem' }}>{c.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: statusColor[c.status] ?? '#94a3b8', fontSize: '0.75rem' }}>{c.status}</span>
                <select
                  value={c.status}
                  onChange={(e) => updateMutation.mutate({ id: c.id, status: e.target.value })}
                  style={{ background: '#0f172a', border: '1px solid #334155', color: '#94a3b8', padding: '0.2rem 0.4rem', borderRadius: '0.25rem', fontSize: '0.75rem' }}
                >
                  <option value="unread">Unread</option>
                  <option value="read">Read</option>
                  <option value="replied">Replied</option>
                  <option value="spam">Spam</option>
                </select>
              </div>
            </div>
            {c.subject && <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.25rem', fontWeight: 500 }}>{c.subject}</div>}
            <div style={{ color: '#64748b', fontSize: '0.875rem' }}>{c.message}</div>
          </div>
        ))}
        {data?.data.length === 0 && <div style={{ color: '#64748b', textAlign: 'center', padding: '2rem' }}>No messages</div>}
      </div>
    </div>
  )
}
