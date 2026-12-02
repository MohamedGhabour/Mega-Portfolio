import type { ReactNode } from 'react'

interface FormSectionProps {
  title: string
  children: ReactNode
}

export default function FormSection({ title, children }: FormSectionProps) {
  return (
    <div style={{ background: '#1e293b', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '1.5rem' }}>
      <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#cbd5e1', marginBottom: '1.25rem', borderBottom: '1px solid #334155', paddingBottom: '0.75rem' }}>
        {title}
      </h2>
      {children}
    </div>
  )
}
