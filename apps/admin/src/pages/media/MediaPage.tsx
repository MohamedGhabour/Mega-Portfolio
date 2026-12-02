import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { IMediaAsset, PaginatedResponse } from '@mega/types'

export default function MediaPage() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['media'],
    queryFn: () => api.get<PaginatedResponse<IMediaAsset>>('/media?limit=50').then((r) => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/media/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  })

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (isLoading) return <div style={{ color: '#94a3b8' }}>Loading…</div>

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Media Library</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
        {data?.data.map((asset) => (
          <div key={asset.id} style={{ background: '#1e293b', borderRadius: '0.75rem', overflow: 'hidden' }}>
            {asset.mimeType.startsWith('image/') ? (
              <img src={asset.url} alt={asset.filename} style={{ width: '100%', height: '140px', objectFit: 'cover', display: 'block' }} />
            ) : (
              <div style={{ width: '100%', height: '140px', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: '2rem' }}>📄</div>
            )}
            <div style={{ padding: '0.75rem' }}>
              <div style={{ color: '#f1f5f9', fontSize: '0.8rem', marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{asset.filename}</div>
              <div style={{ color: '#64748b', fontSize: '0.75rem', marginBottom: '0.5rem' }}>{formatSize(asset.size)}</div>
              <button onClick={() => { if (confirm('Delete asset?')) deleteMutation.mutate(asset.id) }} style={{ background: 'none', border: '1px solid #7f1d1d', color: '#fca5a5', padding: '0.2rem 0.5rem', borderRadius: '0.25rem', cursor: 'pointer', fontSize: '0.75rem', width: '100%' }}>
                Delete
              </button>
            </div>
          </div>
        ))}
        {data?.data.length === 0 && <div style={{ color: '#64748b', gridColumn: '1/-1', textAlign: 'center', padding: '2rem' }}>No media assets</div>}
      </div>
    </div>
  )
}
