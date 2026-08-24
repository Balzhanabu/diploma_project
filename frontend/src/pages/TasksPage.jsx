import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api/axios'

const STATUS_LABEL = { new: 'Новая', in_progress: 'В работе', review: 'На проверке', completed: 'Завершена' }
const STATUS_BADGE = { new: 'badge-new', in_progress: 'badge-progress', review: 'badge-review', completed: 'badge-done' }
const PRIORITY_BADGE = { high: 'badge-high', medium: 'badge-medium', low: 'badge-low' }
const PRIORITY_LABEL = { high: 'Высокий', medium: 'Средний', low: 'Низкий' }

export default function TasksPage() {
  const navigate = useNavigate()
  const { user } = useSelector((s) => s.auth)
  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [searchParams] = useSearchParams()
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || 'all')
  const [filterDept, setFilterDept] = useState('all')

  const isManager = ['admin', 'manager'].includes(user?.role)

  useEffect(() => {
    api.get('/tasks').then((r) => setTasks(r.data))
    if (isManager) {
      api.get('/employees').then((r) => setEmployees(r.data))
      api.get('/departments').then((r) => setDepartments(r.data))
    }
  }, [isManager])

  // Карта: employee_id → department_id
  const empDeptMap = Object.fromEntries(employees.map((e) => [e.employee_id, e.department_id]))
  const deptMap = Object.fromEntries(departments.map((d) => [d.department_id, d]))

  const filtered = tasks.filter((t) => {
    if (filterStatus !== 'all' && t.status !== filterStatus) return false
    if (filterDept === 'all') return true
    if (filterDept === 'none') return !t.employee_id || !empDeptMap[t.employee_id]
    return t.employee_id && empDeptMap[t.employee_id] === parseInt(filterDept)
  })

  return (
    <div>
      <div className="page-header">
        <h1>Задачи</h1>
      </div>

      {/* Фильтр по статусу */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {['all', 'new', 'in_progress', 'review', 'completed'].map((s) => (
          <button
            key={s}
            className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterStatus(s)}
          >
            {s === 'all' ? 'Все статусы' : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {/* Фильтр по отделу (только для менеджеров/admin) */}
      {isManager && departments.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          <button
            className={`btn btn-sm ${filterDept === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterDept('all')}
          >
            Все отделы
          </button>
          {departments.map((d) => {
            const cnt = tasks.filter((t) => t.employee_id && empDeptMap[t.employee_id] === d.department_id).length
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

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Задача</th>
              <th>Проект</th>
              {isManager && <th>Отдел</th>}
              <th>Приоритет</th>
              <th>Статус</th>
              <th>Прогресс</th>
              <th>Дедлайн</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => {
              const dept = t.employee_id ? deptMap[empDeptMap[t.employee_id]] : null
              return (
                <tr key={t.task_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tasks/${t.task_id}`)}>
                  <td style={{ fontWeight: 500 }}>{t.name}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>#{t.project_id}</td>
                  {isManager && (
                    <td>
                      {dept
                        ? <span style={{ fontSize: 11, background: '#eff6ff', color: '#1d4ed8', padding: '2px 6px', borderRadius: 4, fontWeight: 500 }}>
                            [{dept.code}]
                          </span>
                        : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                    </td>
                  )}
                  <td><span className={`badge ${PRIORITY_BADGE[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span></td>
                  <td><span className={`badge ${STATUS_BADGE[t.status]}`}>{STATUS_LABEL[t.status]}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 80, height: 6, background: '#e0e0e0', borderRadius: 3 }}>
                        <div style={{ width: `${t.progress_percent}%`, height: '100%', background: 'var(--primary)', borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: 12 }}>{t.progress_percent}%</span>
                    </div>
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.date_end || '—'}</td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={isManager ? 7 : 6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>Задач нет</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
