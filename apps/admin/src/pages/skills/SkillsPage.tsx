import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import type { ISkill, PaginatedResponse } from '@mega/types'

export default function SkillsPage() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['skills'],
    queryFn: () => api.get<PaginatedResponse<ISkill>>('/skills?limit=100').then((r) => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/skills/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['skills'] }),
  })

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  const byCategory = (data?.data ?? []).reduce<Record<string, ISkill[]>>((acc, s) => {
    const cat = s.category.en || 'Other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(s)
    return acc
  }, {})

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Skills</h1>
        <Link to="/skills/new" style={{ background: '#6366f1', color: 'white', padding: '0.5rem 1rem', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.875rem' }}>
          + New Skill
        </Link>
      </div>

      {Object.entries(byCategory).map(([cat, skills]) => (
        <div key={cat} style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ color: '#94a3b8', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{cat}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {skills.map((s) => (
              <div key={s.id} style={{ background: '#1e293b', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: '#f1f5f9', fontSize: '0.875rem' }}>{s.name.en}</span>
                <span style={{ color: '#6366f1', fontSize: '0.75rem' }}>{'★'.repeat(s.proficiency)}</span>
                <Link to={`/skills/${s.id}/edit`} style={{ background: 'none', border: 'none', color: '#6366f1', textDecoration: 'none', cursor: 'pointer', fontSize: '0.75rem', padding: '0' }}>✎</Link>
                <button onClick={() => { if (confirm('Delete skill?')) deleteMutation.mutate(s.id) }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.75rem', padding: '0' }}>×</button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
