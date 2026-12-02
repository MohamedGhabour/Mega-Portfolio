import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

export default function DashboardPage() {
  const { data: projects } = useQuery({
    queryKey: ['projects-count'],
    queryFn: () => api.get('/projects?limit=1').then((r) => r.data.meta?.total ?? 0),
  })
  const { data: posts } = useQuery({
    queryKey: ['blog-count'],
    queryFn: () => api.get('/blog?limit=1').then((r) => r.data.meta?.total ?? 0),
  })
  const { data: contacts } = useQuery({
    queryKey: ['contacts-count'],
    queryFn: () => api.get('/contact?limit=1').then((r) => r.data.meta?.total ?? 0),
  })
  const { data: bookings } = useQuery({
    queryKey: ['bookings-count'],
    queryFn: () => api.get('/bookings?limit=1').then((r) => r.data.meta?.total ?? 0),
  })

  const stats = [
    { label: 'Projects', value: projects ?? '—' },
    { label: 'Blog Posts', value: posts ?? '—' },
    { label: 'Contacts', value: contacts ?? '—' },
    { label: 'Bookings', value: bookings ?? '—' },
  ]

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '2rem' }}>Dashboard</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
        {stats.map((s) => (
          <div key={s.label} style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem' }}>
            <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.5rem' }}>{s.label}</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f1f5f9' }}>{s.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
