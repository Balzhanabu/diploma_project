import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api/axios'

const STATUS_LABEL = { planning: 'В планировании', active: 'Активный', completed: 'Завершён' }
const STATUS_BADGE = { planning: 'badge-new', active: 'badge-progress', completed: 'badge-done' }

export default function ProjectsPage() {
  const { user } = useSelector((s) => s.auth)
  const [projects, setProjects] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [searchParams] = useSearchParams()
  const [filterDept, setFilterDept] = useState('all')
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || 'all')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', date_start: '', date_end: '' })
  const [error, setError] = useState('')

  const isManager = ['admin', 'manager'].includes(user?.role)

  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data))
    if (isManager) {
      api.get('/employees').then((r) => setEmployees(r.data))
      api.get('/departments').then((r) => setDepartments(r.data))
    }
  }, [isManager])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const payload = { ...form }
      if (!payload.date_start) delete payload.date_start
      if (!payload.date_end) delete payload.date_end
      const { data } = await api.post('/projects', payload)
      setProjects([data, ...projects])
      setShowForm(false)
      setForm({ name: '', description: '', date_start: '', date_end: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка создания')
    }
  }

  // Карта: employee_id → department
  const empDeptMap = Object.fromEntries(
    employees.map((e) => [e.employee_id, e.department])
  )

  const filtered = projects.filter((p) => {
    if (filterStatus !== 'all' && p.status !== filterStatus) return false
    if (filterDept === 'all') return true
    const dept = p.created_by ? empDeptMap[p.created_by] : null
    if (filterDept === 'none') return !dept
    return dept && dept.department_id === parseInt(filterDept)
  })

  return (
    <div>
      <div className="page-header">
        <h1>Проекты</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Отмена' : '+ Новый проект'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 16 }}>Создать проект</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Название *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Описание</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Дата начала</label>
                <input type="date" value={form.date_start} onChange={(e) => setForm({ ...form, date_start: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Дата окончания</label>
                <input type="date" value={form.date_end} onChange={(e) => setForm({ ...form, date_end: e.target.value })} />
              </div>
            </div>
            {error && <div className="error-msg">{error}</div>}
            <button type="submit" className="btn btn-primary">Создать</button>
          </form>
        </div>
      )}

      {/* Фильтр по статусу */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {['all', 'planning', 'active', 'completed'].map((s) => (
          <button
            key={s}
            className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterStatus(s)}
          >
            {s === 'all' ? 'Все статусы' : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {/* Фильтр по отделу (только менеджеры) */}
      {isManager && departments.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          <button
            className={`btn btn-sm ${filterDept === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterDept('all')}
          >
            Все отделы
          </button>
          {departments.map((d) => {
            const cnt = projects.filter((p) => {
              const dept = p.created_by ? empDeptMap[p.created_by] : null
              return dept && dept.department_id === d.department_id
            }).length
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
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        {filtered.map((p) => {
          const dept = p.created_by ? empDeptMap[p.created_by] : null
          return (
            <Link key={p.project_id} to={`/projects/${p.project_id}`} style={{ textDecoration: 'none' }}>
              <div
                className="card"
                style={{ cursor: 'pointer', transition: 'box-shadow .2s' }}
                onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,.12)'}
                onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,.08)'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--primary)' }}>{p.name}</h3>
                  <span className={`badge ${STATUS_BADGE[p.status]}`}>{STATUS_LABEL[p.status]}</span>
                </div>
                {p.description && (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
                    {p.description.length > 100 ? p.description.slice(0, 100) + '...' : p.description}
                  </p>
                )}
                {dept && (
                  <div style={{ marginBottom: 8 }}>
                    <span style={{ fontSize: 11, background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 500 }}>
                      [{dept.code}] {dept.name}
                    </span>
                  </div>
                )}
                <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 16 }}>
                  {p.date_start && <span>Начало: {p.date_start}</span>}
                  {p.date_end && <span>Дедлайн: {p.date_end}</span>}
                </div>
              </div>
            </Link>
          )
        })}
        {filtered.length === 0 && (
          <div style={{ color: 'var(--text-muted)', padding: 40, textAlign: 'center', gridColumn: '1 / -1' }}>
            Проектов не найдено
          </div>
        )}
      </div>
    </div>
  )
}
