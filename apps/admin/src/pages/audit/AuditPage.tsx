import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'

interface AuditLog {
  _id: string
  actorId: string
  actorEmail: string
  action: string
  resource: string
  resourceId?: string
  createdAt: string
}

interface AuditResponse {
  data: AuditLog[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export default function AuditPage() {
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['audit', page],
    queryFn: () => api.get<AuditResponse>(`/admin/audit-log?page=${page}&limit=50`).then((r) => r.data),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Audit Log</h1>

      <div style={{ background: '#1e293b', borderRadius: '0.75rem', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #334155' }}>
              {['Time', 'Actor', 'Action', 'Resource'].map((h) => (
                <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#94a3b8', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.data.map((log) => (
              <tr key={log._id} style={{ borderBottom: '1px solid #0f172a' }}>
                <td style={{ padding: '0.6rem 1rem', color: '#64748b' }}>{new Date(log.createdAt).toLocaleString()}</td>
                <td style={{ padding: '0.6rem 1rem', color: '#94a3b8' }}>{log.actorEmail}</td>
                <td style={{ padding: '0.6rem 1rem', color: '#6366f1', fontFamily: 'monospace' }}>{log.action}</td>
                <td style={{ padding: '0.6rem 1rem', color: '#94a3b8' }}>{log.resource}{log.resourceId && <span style={{ color: '#64748b' }}> #{log.resourceId.slice(0, 8)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.meta.totalPages > 1 && (
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', justifyContent: 'center' }}>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', cursor: 'pointer' }}>Prev</button>
          <span style={{ color: '#94a3b8', padding: '0.4rem 0.75rem' }}>{page} / {data.meta.totalPages}</span>
          <button disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)} style={{ background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', cursor: 'pointer' }}>Next</button>
        </div>
      )}
    </div>
  )
}
