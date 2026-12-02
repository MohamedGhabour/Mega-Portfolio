import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import type { IProject, PaginatedResponse } from '@mega/types'

export default function ProjectsPage() {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['projects', page],
    queryFn: () => api.get<PaginatedResponse<IProject>>(`/projects?page=${page}&limit=20`).then((r) => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })

  const publishMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.post(`/projects/${id}/${status === 'published' ? 'unpublish' : 'publish'}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Projects</h1>
        <Link to="/projects/new" style={{ background: '#6366f1', color: 'white', padding: '0.5rem 1rem', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.875rem' }}>
          + New Project
        </Link>
      </div>

      <div style={{ background: '#1e293b', borderRadius: '0.75rem', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #334155' }}>
              {['Title', 'Status', 'Technologies', 'Actions'].map((h) => (
                <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.data.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid #1e293b' }}>
                <td style={{ padding: '0.75rem 1rem', color: '#f1f5f9' }}>{p.title.en}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span style={{ background: p.status === 'published' ? '#14532d' : '#1e3a5f', color: p.status === 'published' ? '#86efac' : '#93c5fd', padding: '0.2rem 0.5rem', borderRadius: '9999px', fontSize: '0.75rem' }}>
                    {p.status}
                  </span>
                </td>
                <td style={{ padding: '0.75rem 1rem', color: '#94a3b8', fontSize: '0.8rem' }}>{p.technologies?.slice(0, 3).join(', ')}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <Link to={`/projects/${p.id}/edit`} style={{ background: 'none', border: '1px solid #334155', color: '#94a3b8', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', textDecoration: 'none', fontSize: '0.75rem', marginRight: '0.5rem' }}>
                    Edit
                  </Link>
                  <button onClick={() => publishMutation.mutate({ id: p.id, status: p.status })} style={{ background: 'none', border: '1px solid #334155', color: '#94a3b8', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', cursor: 'pointer', fontSize: '0.75rem', marginRight: '0.5rem' }}>
                    {p.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button onClick={() => { if (confirm('Delete this project?')) deleteMutation.mutate(p.id) }} style={{ background: 'none', border: '1px solid #7f1d1d', color: '#fca5a5', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', cursor: 'pointer', fontSize: '0.75rem' }}>
                    Delete
                  </button>
                </td>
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
