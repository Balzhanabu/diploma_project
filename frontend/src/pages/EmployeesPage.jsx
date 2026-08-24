import { useEffect, useState } from 'react'
import api from '../api/axios'

const COMPONENT_COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed']

function RatingBreakdown({ empId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/analytics/employee-rating/${empId}`)
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [empId])

  if (loading) return <div style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>Загрузка...</div>
  if (!data) return null

  return (
    <div style={{ padding: '14px 20px', background: '#f8fafc', borderTop: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>Расшифровка рейтинга: {data.rating.toFixed(1)} / 10</span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {data.total_tasks} задач · {data.completed_tasks} завершено · {data.evals_count} оценок
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {data.components.map((c, i) => (
          <div key={c.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span style={{ fontWeight: 500 }}>{c.label} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({c.weight}%)</span></span>
              <span style={{ color: COMPONENT_COLORS[i], fontWeight: 600 }}>{c.contribution.toFixed(1)} / {(c.weight / 10).toFixed(1)}</span>
            </div>
            <div style={{ height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 4,
                background: COMPONENT_COLORS[i],
                width: `${Math.min(100, (c.raw_score / 10) * 100)}%`,
                transition: 'width .4s ease',
              }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{c.detail}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [users, setUsers] = useState([])
  const [filterDept, setFilterDept] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [showRoles, setShowRoles] = useState(false)
  const [form, setForm] = useState({ user_id: '', full_name: '', position: '', experience: 0, department_id: '', email: '', hourly_rate: '' })
  const [error, setError] = useState('')
  const [expandedEmp, setExpandedEmp] = useState(null)

  useEffect(() => {
    api.get('/employees').then((r) => setEmployees(r.data))
    api.get('/departments').then((r) => setDepartments(r.data))
    api.get('/users').then((r) => setUsers(r.data)).catch(() => {})
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const payload = {
        ...form,
        user_id: parseInt(form.user_id),
        experience: parseInt(form.experience),
        department_id: form.department_id ? parseInt(form.department_id) : null,
        hourly_rate: form.hourly_rate ? parseFloat(form.hourly_rate) : 0,
        email: form.email || null,
      }
      const { data } = await api.post('/employees', payload)
      setEmployees([...employees, data])
      setShowForm(false)
      setForm({ user_id: '', full_name: '', position: '', experience: 0, department_id: '', email: '', hourly_rate: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleRoleAssign = async (userId, role) => {
    await api.patch(`/users/${userId}/role`, { role })
    setUsers(users.map((u) => u.user_id === userId ? { ...u, role } : u))
  }

  const getRatingStars = (rating) => {
    const stars = Math.round(rating / 2)
    return '★'.repeat(stars) + '☆'.repeat(5 - stars)
  }

  const filtered = filterDept === 'all'
    ? employees
    : filterDept === 'none'
      ? employees.filter((e) => !e.department_id)
      : employees.filter((e) => e.department_id === parseInt(filterDept))

  // Группировка для таблицы по отделам
  const deptMap = Object.fromEntries(departments.map((d) => [d.department_id, d]))

  return (
    <div>
      <div className="page-header">
        <h1>Сотрудники</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Отмена' : '+ Создать профиль'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div
          onClick={() => setShowRoles(!showRoles)}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: showRoles ? 14 : 0 }}
        >
          <h3 style={{ fontSize: 15, margin: 0 }}>Управление ролями пользователей</h3>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{showRoles ? '▲ Свернуть' : '▼ Развернуть'}</span>
        </div>
        {showRoles && <table>
          <thead>
            <tr>
              <th>Логин</th>
              <th>Текущая роль</th>
              <th>Изменить роль</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.user_id}>
                <td style={{ fontWeight: 500 }}>{u.login}</td>
                <td>
                  <span style={{
                    fontSize: 12, padding: '2px 10px', borderRadius: 12, fontWeight: 600,
                    background: u.role === 'admin' ? '#fef3c7' : u.role === 'manager' ? '#dbeafe' : '#f0fdf4',
                    color: u.role === 'admin' ? '#92400e' : u.role === 'manager' ? '#1e40af' : '#166534',
                  }}>
                    {u.role === 'admin' ? 'Администратор' : u.role === 'manager' ? 'Менеджер' : u.role === 'engineer' ? 'Инженер' : '—'}
                  </span>
                </td>
                <td>
                  <select
                    value={u.role || ''}
                    onChange={(e) => handleRoleAssign(u.user_id, e.target.value)}
                    style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, cursor: 'pointer' }}
                  >
                    <option value="engineer">Инженер</option>
                    <option value="manager">Менеджер</option>
                    <option value="admin">Администратор</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 14 }}>Создать профиль сотрудника</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Пользователь *</label>
                <select value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })} required>
                  <option value="">— Выбрать —</option>
                  {users.filter((u) => u.role).map((u) => (
                    <option key={u.user_id} value={u.user_id}>{u.login} ({u.role})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>ФИО *</label>
                <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Должность</label>
                <input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Стаж (лет)</label>
                <input type="number" min={0} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Отдел</label>
                <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                  <option value="">— Без отдела —</option>
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>[{d.code}] {d.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
              </div>
              <div className="form-group">
                <label>Часовая ставка (₸/ч)</label>
                <input type="number" min="0" step="0.01" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} />
              </div>
            </div>
            {error && <div className="error-msg">{error}</div>}
            <button type="submit" className="btn btn-primary btn-sm">Создать</button>
          </form>
        </div>
      )}

      {/* Фильтр по отделам */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button
          className={`btn btn-sm ${filterDept === 'all' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFilterDept('all')}
        >
          Все ({employees.length})
        </button>
        {departments.map((d) => {
          const cnt = employees.filter((e) => e.department_id === d.department_id).length
          if (cnt === 0) return null
          return (
            <button
              key={d.department_id}
              className={`btn btn-sm ${filterDept === String(d.department_id) ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterDept(String(d.department_id))}
              title={d.name}
            >
              [{d.code}] {cnt}
            </button>
          )
        })}
        {employees.filter((e) => !e.department_id).length > 0 && (
          <button
            className={`btn btn-sm ${filterDept === 'none' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterDept('none')}
          >
            Без отдела ({employees.filter((e) => !e.department_id).length})
          </button>
        )}
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>ФИО</th>
              <th>Отдел</th>
              <th>Должность</th>
              <th>Email</th>
              <th>Ставка (₸/ч)</th>
              <th>Стаж</th>
              <th>Рейтинг</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => {
              const dept = e.department || (e.department_id ? deptMap[e.department_id] : null)
              const isExpanded = expandedEmp === e.employee_id
              return (
                <>
                  <tr
                    key={e.employee_id}
                    onClick={() => setExpandedEmp(isExpanded ? null : e.employee_id)}
                    style={{ cursor: 'pointer', background: isExpanded ? '#eff6ff' : undefined }}
                  >
                    <td style={{ fontWeight: 500 }}>{e.full_name}</td>
                    <td>
                      {dept
                        ? <span style={{ fontSize: 12, background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 500 }}>
                            [{dept.code}] {dept.name}
                          </span>
                        : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{e.position || '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{e.email || '—'}</td>
                    <td style={{ fontSize: 13 }}>{e.hourly_rate ? Number(e.hourly_rate).toLocaleString('ru-RU') : '—'}</td>
                    <td>{e.experience} лет</td>
                    <td>
                      <span style={{ color: '#f59e0b', letterSpacing: 2 }}>{getRatingStars(e.rating)}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 6 }}>{e.rating.toFixed(1)}</span>
                      <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--text-muted)' }}>{isExpanded ? '▲' : '▼'}</span>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr key={`breakdown-${e.employee_id}`}>
                      <td colSpan={7} style={{ padding: 0 }}>
                        <RatingBreakdown empId={e.employee_id} />
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>Нет сотрудников</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
