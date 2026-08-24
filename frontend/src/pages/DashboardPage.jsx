import { useEffect, useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const STATUS_COLORS = { planning: '#64b5f6', active: '#ffb74d', completed: '#81c784' }

const STAT_CARDS = [
  { label: 'Всего проектов',  icon: '📁', color: '#1F4E79', link: '/projects' },
  { label: 'Активных задач',  icon: '⚡', color: '#e65100', link: '/tasks?status=in_progress' },
  { label: 'Завершено задач', icon: '✅', color: '#2e7d32', link: '/tasks?status=completed' },
  { label: 'Уведомлений',     icon: '🔔', color: '#6a1b9a', anchor: 'notif-section' },
]

export default function DashboardPage() {
  const { user } = useSelector((s) => s.auth)
  const navigate = useNavigate()
  const notifRef = useRef(null)
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data))
    api.get('/tasks').then((r) => setTasks(r.data))
    api.get('/notifications').then((r) => setNotifications(r.data.filter((n) => !n.is_read)))
  }, [])

  const projectStats = ['planning', 'active', 'completed'].map((s) => ({
    status: s,
    name: s === 'planning' ? 'В планировании' : s === 'active' ? 'Активные' : 'Завершённые',
    value: projects.filter((p) => p.status === s).length,
    color: STATUS_COLORS[s],
  }))

  const taskStats = ['new', 'in_progress', 'review', 'completed'].map((s) => ({
    status: s,
    name: s === 'new' ? 'Новые' : s === 'in_progress' ? 'В работе' : s === 'review' ? 'На проверке' : 'Завершены',
    count: tasks.filter((t) => t.status === s).length,
  }))

  const statValues = [
    projects.length,
    tasks.filter((t) => t.status === 'in_progress').length,
    tasks.filter((t) => t.status === 'completed').length,
    notifications.length,
  ]

  const handleStatClick = (card) => {
    if (card.link) { navigate(card.link); return }
    if (card.anchor) notifRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handlePieClick = (entry) => {
    if (entry?.status) navigate(`/projects?status=${entry.status}`)
  }

  const handleBarClick = (data) => {
    if (data?.activePayload?.[0]?.payload?.status)
      navigate(`/tasks?status=${data.activePayload[0].payload.status}`)
  }

  return (
    <div>
      <div className="page-header">
        <h1>Дашборд</h1>
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Добро пожаловать, {user?.full_name ? user.full_name.split(' ')[1] || user.full_name.split(' ')[0] : user?.login}!
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {STAT_CARDS.map((card, i) => (
          <div
            key={card.label}
            className="card"
            onClick={() => handleStatClick(card)}
            style={{
              display: 'flex', alignItems: 'center', gap: 14,
              cursor: 'pointer', transition: 'box-shadow .15s, transform .15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,.15)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={(e) => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = '' }}
          >
            <div style={{ fontSize: 28 }}>{card.icon}</div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 700, color: card.color }}>{statValues[i]}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{card.label}</div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: 16, color: 'var(--text-muted)', opacity: 0.5 }}>›</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ marginBottom: 4, fontSize: 15 }}>Статус задач</h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>Нажмите на столбец для фильтрации</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={taskStats} onClick={handleBarClick} style={{ cursor: 'pointer' }}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 4, fontSize: 15 }}>Проекты по статусам</h3>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>Нажмите на сегмент для фильтрации</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={projectStats} dataKey="value" nameKey="name"
                cx="50%" cy="50%" outerRadius={80} label
                onClick={handlePieClick}
                style={{ cursor: 'pointer' }}
              >
                {projectStats.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {notifications.length > 0 && (
        <div className="card" ref={notifRef} id="notif-section">
          <h3 style={{ marginBottom: 12, fontSize: 15 }}>🔔 Непрочитанные уведомления</h3>
          {notifications.slice(0, 5).map((n) => (
            <div key={n.notification_id} style={{
              padding: '8px 12px', background: '#fff8e1', borderRadius: 6,
              marginBottom: 6, fontSize: 13, borderLeft: '3px solid var(--accent)'
            }}>
              {n.message}
            </div>
          ))}
          {notifications.length > 5 && (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
              + ещё {notifications.length - 5} уведомлений
            </div>
          )}
        </div>
      )}
    </div>
  )
}
