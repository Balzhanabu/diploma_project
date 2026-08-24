import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { logout } from '../store/slices/authSlice'
import { useEffect, useState, useRef } from 'react'
import api from '../api/axios'

const NAV = [
  { path: '/',                  label: 'Дашборд',         icon: '▦' },
  { path: '/projects',          label: 'Проекты',          icon: '📁' },
  { path: '/gantt',             label: 'Диаграмма Ганта',  icon: '📅' },
  { path: '/tasks',             label: 'Задачи',           icon: '✅' },
  { path: '/material-requests', label: 'Заявки',           icon: '📋' },
  { path: '/storage',           label: 'Склад',            icon: '🏭' },
  { path: '/employees',         label: 'Сотрудники',       icon: '👥', roles: ['admin', 'manager'] },
  { path: '/messages',          label: 'Сообщения',        icon: '✉' },
  { path: '/analytics',         label: 'Аналитика',        icon: '📊' },
  { path: '/audit',             label: 'Журнал аудита',    icon: '🔍', roles: ['admin'] },
]

export default function Layout({ children }) {
  const { user } = useSelector((s) => s.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!user) return
    const load = () => api.get('/messages/unread-count').then((r) => setUnread(r.data.unread)).catch(() => {})
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [user])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const visibleNav = NAV.filter((n) => !n.roles || n.roles.includes(user?.role))
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const searchRef = useRef()

  const handleSearch = (e) => {
    e.preventDefault()
    const q = searchQ.trim()
    if (q.length < 2) return
    navigate(`/search?q=${encodeURIComponent(q)}`)
    setSearchQ('')
    if (searchRef.current) searchRef.current.blur()
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Мобильный оверлей */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 99, display: 'none' }}
          className="mobile-overlay" />
      )}

      {/* Мобильная шапка */}
      <div className="mobile-header" style={{
        display: 'none', position: 'fixed', top: 0, left: 0, right: 0, height: 52,
        background: 'var(--primary)', color: '#fff', zIndex: 100,
        alignItems: 'center', padding: '0 16px', gap: 12,
      }}>
        <button onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>
          ☰
        </button>
        <span style={{ fontWeight: 700, fontSize: 14 }}>КТ — Система для учёта ресурсов</span>
      </div>

      <aside style={{
        width: 'var(--sidebar-width)', background: 'var(--primary)', color: '#fff',
        display: 'flex', flexDirection: 'column', position: 'fixed', height: '100vh',
        zIndex: 100, transition: 'transform .25s',
      }}
        className={sidebarOpen ? 'sidebar sidebar-open' : 'sidebar'}
      >
        <div style={{ padding: '20px 16px', borderBottom: '1px solid rgba(255,255,255,.15)' }}>
          <div style={{ fontSize: 13, opacity: 0.7, marginBottom: 4 }}>АО «Казахтелеком»</div>
          <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3, marginBottom: 12 }}>Система для учёта ресурсов</div>
          <form onSubmit={handleSearch}>
            <div style={{ position: 'relative' }}>
              <input
                ref={searchRef}
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Поиск..."
                style={{
                  width: '100%', padding: '7px 32px 7px 10px',
                  background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)',
                  borderRadius: 6, color: '#fff', fontSize: 13, outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={(e) => (e.target.style.background = 'rgba(255,255,255,.2)')}
                onBlur={(e) => (e.target.style.background = 'rgba(255,255,255,.12)')}
              />
              <button type="submit" style={{
                position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', color: 'rgba(255,255,255,.7)',
                cursor: 'pointer', fontSize: 14, padding: 0, lineHeight: 1,
              }}>🔍</button>
            </div>
          </form>
        </div>

        <nav style={{ flex: 1, padding: '12px 0' }}>
          {visibleNav.map((n) => (
            <Link
              key={n.path}
              to={n.path}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 16px', fontSize: 14,
                background: pathname === n.path ? 'rgba(255,255,255,.15)' : 'transparent',
                borderLeft: pathname === n.path ? '3px solid var(--accent)' : '3px solid transparent',
                color: '#fff', transition: 'background .15s',
              }}
            >
              <span>{n.icon}</span>
              <span style={{ flex: 1 }}>{n.label}</span>
              {n.path === '/messages' && unread > 0 && (
                <span style={{ background: '#ef4444', color: '#fff', borderRadius: 10, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>
                  {unread}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,.15)' }}>
          <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 2 }}>{user?.login}</div>
          <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 10, textTransform: 'uppercase' }}>
            {user?.role === 'admin' ? 'Администратор' : user?.role === 'manager' ? 'Менеджер' : 'Инженер'}
          </div>
          <button
            onClick={handleLogout}
            style={{ background: 'rgba(255,255,255,.15)', border: 'none', color: '#fff',
              padding: '7px 14px', borderRadius: 6, fontSize: 13, cursor: 'pointer', width: '100%' }}
          >
            Выйти
          </button>
        </div>
      </aside>

      <main style={{ marginLeft: 'var(--sidebar-width)', flex: 1, padding: '24px', minHeight: '100vh' }}>
        {children}
      </main>
    </div>
  )
}
