import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { IService, PaginatedResponse } from '@mega/types'

export default function ServicesPage() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['services'],
    queryFn: () => api.get<PaginatedResponse<IService>>('/services?limit=50').then((r) => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/services/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Services</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {data?.data.map((s) => (
          <div key={s.id} style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ fontWeight: 600, color: '#f1f5f9', marginBottom: '0.5rem' }}>{s.title.en}</div>
              <span style={{ background: s.bookingEnabled ? '#14532d' : '#1e3a5f', color: s.bookingEnabled ? '#86efac' : '#93c5fd', padding: '0.15rem 0.4rem', borderRadius: '9999px', fontSize: '0.7rem' }}>
                {s.bookingEnabled ? 'Bookable' : 'Disabled'}
              </span>
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.75rem' }}>{s.description.en}</div>
            {s.priceRange && <div style={{ color: '#6366f1', fontSize: '0.875rem', marginBottom: '0.75rem' }}>{s.priceRange.en}</div>}
            <button onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(s.id) }} style={{ background: 'none', border: '1px solid #7f1d1d', color: '#fca5a5', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', cursor: 'pointer', fontSize: '0.75rem' }}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
