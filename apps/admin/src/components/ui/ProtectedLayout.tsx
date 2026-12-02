import { useState, useEffect } from 'react'
import { Navigate, Outlet, Link, useLocation } from 'react-router-dom'
import axios from 'axios'
import { tokenStore } from '../../store/auth'
import { useAuth } from '../../hooks/useAuth'

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard' },
  { path: '/projects', label: 'Projects' },
  { path: '/blog', label: 'Blog' },
  { path: '/skills', label: 'Skills' },
  { path: '/experience', label: 'Experience' },
  { path: '/services', label: 'Services' },
  { path: '/bookings', label: 'Bookings' },
  { path: '/contacts', label: 'Contacts' },
  { path: '/media', label: 'Media' },
  { path: '/settings', label: 'Settings' },
  { path: '/audit', label: 'Audit Log' },
]

export default function ProtectedLayout() {
  const location = useLocation()
  const { logout } = useAuth()
  const [authChecked, setAuthChecked] = useState(tokenStore.isAuthenticated())

  useEffect(() => {
    if (tokenStore.isAuthenticated()) return
    axios
      .post<{ data: { accessToken: string; user: { id: string; email: string; name: string; role: 'super_admin' | 'editor' | 'visitor' } } }>(
        '/api/v1/auth/admin/refresh',
        {},
        { withCredentials: true }
      )
      .then((res) => {
        const { accessToken, user } = res.data.data
        tokenStore.setAuth(accessToken, user)
      })
      .catch(() => { /* no valid cookie — will redirect to /login */ })
      .finally(() => setAuthChecked(true))
  }, [])

  if (!authChecked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#0f172a', color: '#94a3b8' }}>
        Authenticating…
      </div>
    )
  }

  if (!tokenStore.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const user = tokenStore.getUser()

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a', color: '#f1f5f9' }}>
      <aside style={{ width: '240px', background: '#1e293b', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid #334155' }}>
          <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#6366f1' }}>Portfolio Admin</span>
        </div>
        <nav style={{ flex: 1, padding: '1rem 0' }}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'block',
                padding: '0.6rem 1.5rem',
                color: location.pathname === item.path ? '#6366f1' : '#94a3b8',
                textDecoration: 'none',
                fontSize: '0.9rem',
                background: location.pathname === item.path ? 'rgba(99,102,241,0.1)' : 'transparent',
                borderLeft: location.pathname === item.path ? '3px solid #6366f1' : '3px solid transparent',
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #334155' }}>
          <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            {user?.name} · {user?.role}
          </div>
          <button
            onClick={logout}
            style={{ background: 'none', border: '1px solid #334155', color: '#94a3b8', padding: '0.4rem 0.75rem', borderRadius: '0.375rem', cursor: 'pointer', fontSize: '0.8rem', width: '100%' }}
          >
            Logout
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}
