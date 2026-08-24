import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api/axios'
import EmployeeSearchSelect from '../components/EmployeeSearchSelect'

const PRIORITY_LABEL = { high: 'Высокий', medium: 'Средний', low: 'Низкий' }
const STATUS_LABEL = { new: 'Новая', in_progress: 'В работе', review: 'На проверке', completed: 'Завершена' }
const STATUS_BADGE = { new: 'badge-new', in_progress: 'badge-progress', review: 'badge-review', completed: 'badge-done' }
const PRIORITY_BADGE = { high: 'badge-high', medium: 'badge-medium', low: 'badge-low' }

export default function ProjectDetailPage() {
  const { id } = useParams()
  const { user } = useSelector((s) => s.auth)
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [forecast, setForecast] = useState(null)
  const [budget, setBudget] = useState(null)
  const [budgetForm, setBudgetForm] = useState({ planned_budget: '', planned_labor: '', planned_materials: '', notes: '' })
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [taskForm, setTaskForm] = useState({ name: '', description: '', priority: 'medium', date_start: '', date_end: '', employee_id: '' })
  const [error, setError] = useState('')
  const [showMembersPanel, setShowMembersPanel] = useState(false)
  const [addMemberVal, setAddMemberVal] = useState('')
  const [managerVal, setManagerVal] = useState('')
  const [showManagerEdit, setShowManagerEdit] = useState(false)

  useEffect(() => {
    api.get(`/projects/${id}`).then((r) => { setProject(r.data); setManagerVal(String(r.data.manager_id || '')) })
    api.get('/tasks', { params: { project_id: id } }).then((r) => setTasks(r.data))
    api.get('/analytics/predict/project/' + id).then((r) => setForecast(r.data)).catch(() => {})
    if (['admin', 'manager'].includes(user?.role)) {
      api.get('/employees').then((r) => setEmployees(r.data))
      api.get('/departments').then((r) => setDepartments(r.data))
    }
    if (user?.role === 'admin') {
      api.get(`/budget/${id}`).then((r) => {
        setBudget(r.data)
        setBudgetForm({
          planned_budget: r.data.planned_budget,
          planned_labor: r.data.planned_labor,
          planned_materials: r.data.planned_materials,
          notes: r.data.notes || '',
        })
      }).catch(() => {})
    }
  }, [id, user])

  const handleStatusChange = async (status) => {
    const { data } = await api.patch(`/projects/${id}`, { status })
    setProject(data)
  }

  const handleCreateTask = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const payload = { ...taskForm, project_id: parseInt(id) }
      if (!payload.date_start) delete payload.date_start
      if (!payload.date_end) delete payload.date_end
      if (!payload.employee_id) delete payload.employee_id
      else payload.employee_id = parseInt(payload.employee_id)
      const { data } = await api.post('/tasks', payload)
      setTasks([...tasks, data])
      setShowTaskForm(false)
      setTaskForm({ name: '', description: '', priority: 'medium', date_start: '', date_end: '', employee_id: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleExport = async () => {
    const response = await api.get(`/reports/project/${id}/excel`, { responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `project_${id}_report.xlsx`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleAddMember = async () => {
    if (!addMemberVal) return
    const { data } = await api.post(`/projects/${id}/members`, { employee_id: parseInt(addMemberVal) })
    setProject(data)
    setAddMemberVal('')
  }

  const handleRemoveMember = async (empId) => {
    const { data } = await api.delete(`/projects/${id}/members/${empId}`)
    setProject(data)
  }

  const handleSetManager = async () => {
    const { data } = await api.patch(`/projects/${id}/manager`, {
      manager_id: managerVal ? parseInt(managerVal) : null,
    })
    setProject(data)
    setManagerVal(String(data.manager_id || ''))
    setShowManagerEdit(false)
  }

  const handleBudgetSave = async (e) => {
    e.preventDefault()
    const { data } = await api.put(`/budget/${id}`, {
      planned_budget: parseFloat(budgetForm.planned_budget) || 0,
      planned_labor: parseFloat(budgetForm.planned_labor) || 0,
      planned_materials: parseFloat(budgetForm.planned_materials) || 0,
      notes: budgetForm.notes || null,
    })
    setBudget(data)
    setShowBudgetForm(false)
  }

  const fmt = (n) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₸'

  if (!project) return <div style={{ padding: 40 }}>Загрузка...</div>

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Link to="/projects" style={{ color: 'var(--primary)', fontSize: 13 }}>← Все проекты</Link>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary)', marginBottom: 6 }}>{project.name}</h1>
            {project.description && <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{project.description}</p>}
            <div style={{ display: 'flex', gap: 20, marginTop: 10, fontSize: 13, color: 'var(--text-muted)' }}>
              {project.date_start && <span>📅 Начало: {project.date_start}</span>}
              {project.date_end && <span>🏁 Дедлайн: {project.date_end}</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {['admin', 'manager'].includes(user?.role) && project.status !== 'completed' && (
              <button className="btn btn-secondary btn-sm" onClick={() => handleStatusChange(project.status === 'planning' ? 'active' : 'completed')}>
                {project.status === 'planning' ? '▶ Запустить' : '✅ Завершить'}
              </button>
            )}
            {['admin', 'manager'].includes(user?.role) && (
              <button className="btn btn-secondary btn-sm" onClick={handleExport}>📥 Экспорт Excel</button>
            )}
          </div>
        </div>

        {forecast && (
          <div style={{ marginTop: 16, padding: '12px 16px', background: forecast.is_delayed ? '#fff3e0' : '#e8f5e9', borderRadius: 8 }}>
            <strong>Прогноз ИИ:</strong> {forecast.completed_tasks}/{forecast.total_tasks} задач завершено
            ({forecast.avg_progress}%). Прогнозируемая дата завершения: <strong>{forecast.predicted_end_date}</strong>
            {forecast.is_delayed && <span style={{ color: 'var(--danger)' }}> ⚠ Возможна задержка</span>}
          </div>
        )}
      </div>

      {/* Ответственный и участники */}
      {['admin', 'manager'].includes(user?.role) && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 17 }}>Команда проекта</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowMembersPanel(!showMembersPanel)}>
              {showMembersPanel ? 'Свернуть' : 'Управление'}
            </button>
          </div>

          {/* Ответственный */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4 }}>
              Ответственный
            </div>
            {showManagerEdit ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <EmployeeSearchSelect
                    employees={employees}
                    departments={departments}
                    value={managerVal}
                    onChange={setManagerVal}
                    placeholder="— Не назначен —"
                  />
                </div>
                <button className="btn btn-primary btn-sm" onClick={handleSetManager}>Сохранить</button>
                <button className="btn btn-secondary btn-sm" onClick={() => { setShowManagerEdit(false); setManagerVal(String(project.manager_id || '')) }}>Отмена</button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {project.manager_name ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#1d4ed8', fontSize: 13 }}>
                      {project.manager_name.charAt(0)}
                    </div>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{project.manager_name}</span>
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>— Не назначен —</span>
                )}
                <button className="btn btn-secondary btn-sm" style={{ marginLeft: 8 }} onClick={() => setShowManagerEdit(true)}>
                  Изменить
                </button>
              </div>
            )}
          </div>

          {/* Участники */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4 }}>
              Участники ({project.members?.length || 0})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: showMembersPanel ? 12 : 0 }}>
              {(project.members || []).map((m) => (
                <div key={m.employee_id} style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px',
                  background: '#f1f5f9', borderRadius: 20, fontSize: 13,
                }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>
                    {m.full_name.charAt(0)}
                  </div>
                  <span style={{ fontWeight: 500 }}>{m.full_name}</span>
                  {m.position && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.position}</span>}
                  {showMembersPanel && (
                    <button
                      onClick={() => handleRemoveMember(m.employee_id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 14, lineHeight: 1, padding: '0 2px', marginLeft: 2 }}
                      title="Удалить из проекта"
                    >×</button>
                  )}
                </div>
              ))}
              {(project.members || []).length === 0 && (
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Нет участников</span>
              )}
            </div>

            {showMembersPanel && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                <div style={{ flex: 1 }}>
                  <EmployeeSearchSelect
                    employees={employees.filter((e) => !(project.members || []).some((m) => m.employee_id === e.employee_id))}
                    departments={departments}
                    value={addMemberVal}
                    onChange={setAddMemberVal}
                    placeholder="— Добавить участника —"
                  />
                </div>
                <button className="btn btn-primary btn-sm" onClick={handleAddMember} disabled={!addMemberVal}>
                  + Добавить
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Бюджет проекта — только admin */}
      {user?.role === 'admin' && budget && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 17 }}>Бюджет проекта</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowBudgetForm(!showBudgetForm)}>
              {showBudgetForm ? 'Отмена' : 'Редактировать'}
            </button>
          </div>

          {showBudgetForm ? (
            <form onSubmit={handleBudgetSave}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Общий бюджет (₸)</label>
                  <input type="number" min="0" value={budgetForm.planned_budget}
                    onChange={(e) => setBudgetForm({ ...budgetForm, planned_budget: e.target.value })} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>План трудозатраты (₸)</label>
                  <input type="number" min="0" value={budgetForm.planned_labor}
                    onChange={(e) => setBudgetForm({ ...budgetForm, planned_labor: e.target.value })} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>План материалы (₸)</label>
                  <input type="number" min="0" value={budgetForm.planned_materials}
                    onChange={(e) => setBudgetForm({ ...budgetForm, planned_materials: e.target.value })} />
                </div>
                <div className="form-group" style={{ marginBottom: 0, gridColumn: '1/-1' }}>
                  <label>Примечания</label>
                  <input value={budgetForm.notes}
                    onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">Сохранить</button>
            </form>
          ) : (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
                {[
                  { label: 'Плановый бюджет', value: fmt(budget.planned_budget), color: '#1d4ed8' },
                  { label: 'Факт (итого)', value: fmt(budget.actual_total), color: budget.actual_total > budget.planned_budget ? '#dc2626' : '#16a34a' },
                  { label: 'Факт материалы', value: fmt(budget.actual_materials), color: '#0891b2' },
                  { label: 'Факт трудозатраты', value: fmt(budget.actual_labor), color: '#7c3aed' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color }}>{value}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '10px 14px', borderRadius: 8, background: budget.variance >= 0 ? '#dcfce7' : '#fee2e2' }}>
                <span style={{ fontWeight: 600 }}>
                  {budget.variance >= 0 ? 'Экономия' : 'Перерасход'}:
                </span>{' '}
                <span style={{ fontWeight: 700, color: budget.variance >= 0 ? '#16a34a' : '#dc2626' }}>
                  {fmt(Math.abs(budget.variance))}
                </span>
                {budget.notes && <span style={{ marginLeft: 16, color: 'var(--text-muted)', fontSize: 13 }}>{budget.notes}</span>}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <div className="page-header" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 17 }}>Задачи ({tasks.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskForm(!showTaskForm)}>
            {showTaskForm ? 'Отмена' : '+ Задача'}
          </button>
        </div>

        {showTaskForm && (
          <div style={{ background: '#f8fafc', borderRadius: 8, padding: 16, marginBottom: 16 }}>
            <form onSubmit={handleCreateTask}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Название задачи *</label>
                  <input value={taskForm.name} onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })} required />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Описание</label>
                  <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Приоритет</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option value="high">Высокий</option>
                    <option value="medium">Средний</option>
                    <option value="low">Низкий</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Исполнитель</label>
                  <EmployeeSearchSelect
                    employees={employees}
                    departments={departments}
                    value={taskForm.employee_id}
                    onChange={(v) => setTaskForm({ ...taskForm, employee_id: v })}
                    placeholder="— Не назначен —"
                  />
                </div>
                <div className="form-group">
                  <label>Дата начала</label>
                  <input type="date" value={taskForm.date_start} onChange={(e) => setTaskForm({ ...taskForm, date_start: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Дедлайн</label>
                  <input type="date" value={taskForm.date_end} onChange={(e) => setTaskForm({ ...taskForm, date_end: e.target.value })} />
                </div>
              </div>
              {error && <div className="error-msg">{error}</div>}
              <button type="submit" className="btn btn-primary btn-sm">Создать задачу</button>
            </form>
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th>Задача</th><th>Приоритет</th><th>Статус</th><th>Прогресс</th><th>Дедлайн</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.task_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tasks/${t.task_id}`)}>
                <td style={{ fontWeight: 500 }}>{t.name}</td>
                <td><span className={`badge ${PRIORITY_BADGE[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span></td>
                <td><span className={`badge ${STATUS_BADGE[t.status]}`}>{STATUS_LABEL[t.status]}</span></td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 6, background: '#e0e0e0', borderRadius: 3 }}>
                      <div style={{ width: `${t.progress_percent}%`, height: '100%', background: 'var(--primary)', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 12, minWidth: 30 }}>{t.progress_percent}%</span>
                  </div>
                </td>
                <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.date_end || '—'}</td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>Задач пока нет</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
