import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import api from '../api/axios'

const STATUS_LABEL = {
  new: 'Новая', in_progress: 'В работе', review: 'На проверке',
  completed: 'Завершена', on_hold: 'На паузе',
  planning: 'Планирование', active: 'Активен', cancelled: 'Отменён',
}
const STATUS_COLOR = {
  new: '#6b7280', in_progress: '#2563eb', review: '#7c3aed',
  completed: '#16a34a', on_hold: '#d97706',
  planning: '#64748b', active: '#16a34a', cancelled: '#dc2626',
}
const PRIORITY_LABEL = { high: 'Высокий', medium: 'Средний', low: 'Низкий' }
const PRIORITY_COLOR = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' }

export default function SearchPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q') || ''
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [input, setInput] = useState(q)

  useEffect(() => {
    setInput(q)
    if (q.length < 2) { setResults(null); return }
    setLoading(true)
    api.get('/search', { params: { q } })
      .then((r) => setResults(r.data))
      .catch(() => setResults({ projects: [], tasks: [], employees: [] }))
      .finally(() => setLoading(false))
  }, [q])

  const handleSearch = (e) => {
    e.preventDefault()
    if (input.trim().length < 2) return
    navigate(`/search?q=${encodeURIComponent(input.trim())}`)
  }

  const total = results ? results.projects.length + results.tasks.length + results.employees.length : 0

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1>Поиск</h1>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Поиск по проектам, задачам, сотрудникам..."
          style={{
            flex: 1, padding: '10px 14px', border: '1px solid var(--border)',
            borderRadius: 8, fontSize: 15, outline: 'none',
          }}
          onFocus={(e) => (e.target.style.borderColor = 'var(--primary)')}
          onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
          autoFocus
        />
        <button type="submit" className="btn btn-primary" style={{ padding: '10px 22px', fontSize: 14 }}>
          Найти
        </button>
      </form>

      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Поиск...</div>
      )}

      {!loading && q.length < 2 && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 15 }}>
          Введите минимум 2 символа для поиска
        </div>
      )}

      {!loading && results && total === 0 && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 15 }}>
          Ничего не найдено по запросу «{q}»
        </div>
      )}

      {!loading && results && total > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Найдено: <strong>{total}</strong> результатов по запросу «{q}»
          </div>

          {/* Projects */}
          {results.projects.length > 0 && (
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 18 }}>📁</span>
                <h2 style={{ fontSize: 15, fontWeight: 700 }}>Проекты</h2>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', background: '#f1f5f9', borderRadius: 10, padding: '1px 8px' }}>
                  {results.projects.length}
                </span>
              </div>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {results.projects.map((p, i) => (
                  <Link
                    key={p.project_id}
                    to={`/projects/${p.project_id}`}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '12px 16px', textDecoration: 'none', color: 'inherit',
                      borderBottom: i < results.projects.length - 1 ? '1px solid #f0f0f0' : 'none',
                      transition: 'background .12s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{highlight(p.name, q)}</div>
                      {p.description && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {highlight(p.description, q)}
                        </div>
                      )}
                    </div>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                      background: (STATUS_COLOR[p.status] || '#6b7280') + '18',
                      color: STATUS_COLOR[p.status] || '#6b7280',
                      whiteSpace: 'nowrap',
                    }}>
                      {STATUS_LABEL[p.status] || p.status}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Tasks */}
          {results.tasks.length > 0 && (
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 18 }}>✅</span>
                <h2 style={{ fontSize: 15, fontWeight: 700 }}>Задачи</h2>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', background: '#f1f5f9', borderRadius: 10, padding: '1px 8px' }}>
                  {results.tasks.length}
                </span>
              </div>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {results.tasks.map((t, i) => (
                  <Link
                    key={t.task_id}
                    to={`/tasks/${t.task_id}`}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '12px 16px', textDecoration: 'none', color: 'inherit',
                      borderBottom: i < results.tasks.length - 1 ? '1px solid #f0f0f0' : 'none',
                      transition: 'background .12s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{highlight(t.name, q)}</div>
                      {t.description && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {highlight(t.description, q)}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      {t.priority && (
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 10,
                          background: (PRIORITY_COLOR[t.priority] || '#6b7280') + '18',
                          color: PRIORITY_COLOR[t.priority] || '#6b7280',
                        }}>
                          {PRIORITY_LABEL[t.priority] || t.priority}
                        </span>
                      )}
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                        background: (STATUS_COLOR[t.status] || '#6b7280') + '18',
                        color: STATUS_COLOR[t.status] || '#6b7280',
                      }}>
                        {STATUS_LABEL[t.status] || t.status}
                      </span>
                      {t.progress_percent > 0 && (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.progress_percent}%</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Employees */}
          {results.employees.length > 0 && (
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 18 }}>👥</span>
                <h2 style={{ fontSize: 15, fontWeight: 700 }}>Сотрудники</h2>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', background: '#f1f5f9', borderRadius: 10, padding: '1px 8px' }}>
                  {results.employees.length}
                </span>
              </div>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {results.employees.map((e, i) => (
                  <div
                    key={e.employee_id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '12px 16px',
                      borderBottom: i < results.employees.length - 1 ? '1px solid #f0f0f0' : 'none',
                    }}
                  >
                    <div style={{
                      width: 38, height: 38, borderRadius: '50%', background: '#eff6ff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 15, fontWeight: 700, color: '#2563eb', flexShrink: 0,
                    }}>
                      {e.full_name.charAt(0)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{highlight(e.full_name, q)}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
                        {e.position && <span>{highlight(e.position, q)}</span>}
                        {e.position && e.department && <span style={{ margin: '0 6px' }}>·</span>}
                        {e.department && (
                          <span>
                            {e.department_code && <span style={{ fontWeight: 600, color: '#1d4ed8' }}>[{e.department_code}]</span>} {e.department}
                          </span>
                        )}
                      </div>
                    </div>
                    {e.rating > 0 && (
                      <span style={{ fontSize: 13, color: '#f59e0b', fontWeight: 600, flexShrink: 0 }}>
                        ★ {Number(e.rating).toFixed(1)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function highlight(text, q) {
  if (!text || !q) return text
  const idx = text.toLowerCase().indexOf(q.toLowerCase())
  if (idx === -1) return text
  return (
    <>
      {text.slice(0, idx)}
      <mark style={{ background: '#fef08a', padding: 0, borderRadius: 2 }}>
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  )
}
