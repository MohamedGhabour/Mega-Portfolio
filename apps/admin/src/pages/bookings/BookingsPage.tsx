import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { IBooking, PaginatedResponse } from '@mega/types'

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#1e3a5f', text: '#93c5fd' },
  confirmed: { bg: '#14532d', text: '#86efac' },
  cancelled: { bg: '#7f1d1d', text: '#fca5a5' },
  completed: { bg: '#1c1917', text: '#a8a29e' },
}

export default function BookingsPage() {
  const qc = useQueryClient()
  const [status, setStatus] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['bookings', status],
    queryFn: () => api.get<PaginatedResponse<IBooking>>(`/bookings?limit=50${status ? `&status=${status}` : ''}`).then((r) => r.data),
  })

  const confirmMutation = useMutation({
    mutationFn: (id: string) => api.post(`/bookings/${id}/confirm`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  })

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.post(`/bookings/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Bookings</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ background: '#1e293b', border: '1px solid #334155', color: '#f1f5f9', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', fontSize: '0.875rem' }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {data?.data.map((b) => {
          const colors = STATUS_COLORS[b.status] ?? STATUS_COLORS.pending
          return (
            <div key={b.id} style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{b.visitorName}</span>
                  <span style={{ background: colors.bg, color: colors.text, padding: '0.15rem 0.4rem', borderRadius: '9999px', fontSize: '0.7rem' }}>{b.status}</span>
                </div>
                <div style={{ color: '#94a3b8', fontSize: '0.875rem' }}>{b.visitorEmail}</div>
                <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  {new Date(b.slotStart).toLocaleString()} – {new Date(b.slotEnd).toLocaleTimeString()}
                </div>
              </div>
              {b.status === 'pending' && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => confirmMutation.mutate(b.id)} style={{ background: '#14532d', border: 'none', color: '#86efac', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', cursor: 'pointer', fontSize: '0.8rem' }}>Confirm</button>
                  <button onClick={() => cancelMutation.mutate(b.id)} style={{ background: 'none', border: '1px solid #7f1d1d', color: '#fca5a5', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', cursor: 'pointer', fontSize: '0.8rem' }}>Cancel</button>
                </div>
              )}
            </div>
          )
        })}
        {data?.data.length === 0 && <div style={{ color: '#64748b', textAlign: 'center', padding: '2rem' }}>No bookings found</div>}
      </div>
    </div>
  )
}
