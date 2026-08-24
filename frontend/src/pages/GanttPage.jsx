import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api/axios'

// ── constants ────────────────────────────────────────────────
const LEFT_W = 300
const ROW_H  = 44
const HDR_H  = 56
const PX     = { day: 32, week: 9, month: 4 }

const STATUS = {
  completed:   { color: '#16a34a', bg: '#dcfce7', label: 'Завершена'    },
  in_progress: { color: '#2563eb', bg: '#dbeafe', label: 'В работе'     },
  review:      { color: '#d97706', bg: '#fef3c7', label: 'На проверке'  },
  new:         { color: '#6b7280', bg: '#f3f4f6', label: 'Новая'        },
}
const PRIORITY = { high: '#dc2626', medium: '#d97706', low: '#16a34a' }
const PROJECT_COLOR = '#1d4ed8'

// ── helpers ──────────────────────────────────────────────────
const d0      = (d) => { const x = new Date(d); x.setHours(0,0,0,0); return x }
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x }
const diffDays= (a, b) => Math.round((b - a) / 86400000)
const fmtShort= (d) => new Date(d).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})
const fmtFull = (d) => new Date(d).toLocaleDateString('ru-RU',{day:'2-digit',month:'long',year:'numeric'})

// ── main component ────────────────────────────────────────────
export default function GanttPage() {
  const navigate  = useNavigate()
  const { user }  = useSelector((s) => s.auth)

  const [projects,  setProjects]  = useState([])
  const [allTasks,  setAllTasks]  = useState([])
  const [employees, setEmployees] = useState([])
  const [selProj,   setSelProj]   = useState('mine')
  const [zoom,      setZoom]      = useState('week')
  const [collapsed, setCollapsed] = useState({})
  const [tooltip,   setTooltip]   = useState(null)
  const [aiReport,  setAiReport]  = useState(null)
  const [repProj,   setRepProj]   = useState(null)
  const [recommend, setRecommend] = useState(null)
  const [assigning, setAssigning] = useState(null)

  const containerRef = useRef()

  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data))
    api.get('/tasks').then((r) => setAllTasks(r.data))
    api.get('/employees').then((r) => setEmployees(r.data)).catch(() => {})
  }, [])

  // current user's employee record
  const myEmployee = employees.find((e) => e.user_id === user?.user_id)
  const myEmpId    = myEmployee?.employee_id

  const empMap = Object.fromEntries(employees.map((e) => [e.employee_id, e]))
  const pxDay  = PX[zoom]

  // ── filter tasks ─────────────────────────────────────────────
  const filtered = (() => {
    if (selProj === 'mine') {
      return myEmpId ? allTasks.filter((t) => t.employee_id === myEmpId) : []
    }
    if (selProj === 'all') return allTasks
    return allTasks.filter((t) => String(t.project_id) === selProj)
  })()

  const projIds = [...new Set(filtered.map((t) => t.project_id))]
  const pMap    = Object.fromEntries(projects.map((p) => [p.project_id, p]))

  // ── build timeline bounds ─────────────────────────────────────
  const today = d0(new Date())
  const datestamps = [today.getTime()]

  filtered.forEach((t) => {
    if (t.date_start) datestamps.push(d0(t.date_start).getTime())
    if (t.date_end)   datestamps.push(d0(t.date_end).getTime())
  })
  projects.filter((p) => projIds.includes(p.project_id)).forEach((p) => {
    if (p.date_start) datestamps.push(d0(p.date_start).getTime())
    if (p.date_end)   datestamps.push(d0(p.date_end).getTime())
  })

  const tStart = d0(addDays(new Date(Math.min(...datestamps)), -7))
  const tEnd   = d0(addDays(new Date(Math.max(...datestamps)), +21))
  const totalDays  = Math.max(1, diffDays(tStart, tEnd))
  const totalWidth = totalDays * pxDay

  const getX  = (date) => Math.max(0, diffDays(tStart, d0(date)) * pxDay)
  const getW  = (s, e) => Math.max(pxDay, diffDays(d0(s), d0(e)) * pxDay)
  const todayX= getX(today)

  // ── scroll to today ───────────────────────────────────────────
  const scrollToToday = () => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = Math.max(0, todayX - LEFT_W - 120)
    }
  }

  // auto-scroll on data load or filter change
  useEffect(() => {
    if (filtered.length > 0) {
      setTimeout(scrollToToday, 60)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selProj, zoom, allTasks.length])

  // ── build header ──────────────────────────────────────────────
  const months = []
  let cur = new Date(tStart.getFullYear(), tStart.getMonth(), 1)
  while (cur < tEnd) {
    const next = new Date(cur.getFullYear(), cur.getMonth() + 1, 1)
    const s = cur < tStart ? tStart : cur
    const e = next > tEnd  ? tEnd   : next
    months.push({
      label: cur.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }),
      x: getX(s),
      w: Math.max(0, diffDays(s, e)) * pxDay,
    })
    cur = next
  }

  const subs = []
  if (zoom === 'day') {
    let d = new Date(tStart)
    while (d < tEnd) {
      const wd = d.getDay()
      subs.push({ label: String(d.getDate()), x: getX(d), w: pxDay, weekend: wd === 0 || wd === 6 })
      d = addDays(d, 1)
    }
  } else {
    let d = new Date(tStart)
    const dow = d.getDay()
    d = addDays(d, -(dow === 0 ? 6 : dow - 1))
    while (d < tEnd) {
      const nx = addDays(d, 7)
      const x  = Math.max(0, getX(d))
      const w  = Math.min(totalWidth, getX(nx)) - x
      if (w > 0) subs.push({ label: fmtShort(d), x, w })
      d = nx
    }
  }

  // ── build rows ────────────────────────────────────────────────
  const rows = []
  for (const pid of projIds) {
    const p = pMap[pid]
    if (!p) continue
    const pTasks    = filtered.filter((t) => t.project_id === pid)
    const prog      = pTasks.length
      ? Math.round(pTasks.reduce((s, t) => s + (t.progress_percent || 0), 0) / pTasks.length)
      : 0
    const isCollapsed = !!collapsed[pid]
    rows.push({ type: 'project', key: `p-${pid}`, p, prog, count: pTasks.length, isCollapsed })
    if (!isCollapsed) {
      for (const t of pTasks) rows.push({ type: 'task', key: `t-${t.task_id}`, t })
    }
  }

  const toggle = (pid) => setCollapsed((c) => ({ ...c, [pid]: !c[pid] }))

  // ── AI actions ────────────────────────────────────────────────
  const loadReport = async (pid) => {
    setRepProj(pMap[pid]); setAiReport('loading')
    try {
      const { data } = await api.get(`/analytics/predict/project/${pid}/report`)
      setAiReport(data)
    } catch { setAiReport({ report: 'Ошибка загрузки отчёта.' }) }
  }

  const loadRecommend = async (taskId) => {
    setRecommend({ taskId, list: null })
    try {
      const { data } = await api.get(`/analytics/recommend-employee/${taskId}`)
      setRecommend({ taskId, list: data })
    } catch { setRecommend({ taskId, list: [] }) }
  }

  const assignEmployee = async (taskId, employeeId) => {
    setAssigning(taskId)
    try {
      await api.patch(`/tasks/${taskId}`, { employee_id: employeeId })
      const { data } = await api.get('/tasks')
      setAllTasks(data); setRecommend(null)
    } catch { /* ignore */ } finally { setAssigning(null) }
  }

  // ── stats for "mine" filter ───────────────────────────────────
  const myStats = selProj === 'mine' && myEmpId ? (() => {
    const mine = allTasks.filter((t) => t.employee_id === myEmpId)
    return {
      total: mine.length,
      done:  mine.filter((t) => t.status === 'completed').length,
      active:mine.filter((t) => t.status === 'in_progress').length,
      overdue: mine.filter((t) => t.status !== 'completed' && t.date_end && d0(t.date_end) < today).length,
    }
  })() : null

  // ── render ────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', gap: 0 }}>

      {/* ── toolbar ── */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', padding: '0 0 14px', flexShrink: 0 }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)', marginRight: 4 }}>Диаграмма Ганта</h1>

        {/* Project / my tasks filter */}
        <select
          value={selProj}
          onChange={(e) => { setSelProj(e.target.value); setCollapsed({}) }}
          style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 14, minWidth: 240 }}
        >
          <option value="mine">👤 Мои задачи</option>
          <option value="all">📁 Все проекты</option>
          <optgroup label="──────────────">
            {projects.map((p) => (
              <option key={p.project_id} value={String(p.project_id)}>
                {p.name.length > 50 ? p.name.slice(0, 50) + '…' : p.name}
              </option>
            ))}
          </optgroup>
        </select>

        {/* Zoom */}
        <div style={{ display: 'flex', gap: 3, background: '#f1f5f9', borderRadius: 8, padding: 3 }}>
          {[{k:'day',l:'День'},{k:'week',l:'Неделя'},{k:'month',l:'Месяц'}].map((z) => (
            <button key={z.k}
              className={`btn btn-sm ${zoom===z.k?'btn-primary':'btn-secondary'}`}
              style={{ border: 'none', boxShadow: 'none' }}
              onClick={() => setZoom(z.k)}>{z.l}
            </button>
          ))}
        </div>

        {/* Scroll to today */}
        <button
          className="btn btn-secondary btn-sm"
          onClick={scrollToToday}
          title="Прокрутить к сегодняшнему дню"
        >📍 Сегодня</button>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginLeft: 'auto' }}>
          {Object.entries(STATUS).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
              <div style={{ width: 11, height: 11, borderRadius: 3, background: v.color }} />
              <span style={{ color: 'var(--text-muted)' }}>{v.label}</span>
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
            <div style={{ width: 11, height: 11, borderRadius: 3, background: '#fee2e2', border: '1.5px solid #ef4444' }} />
            <span style={{ color: 'var(--text-muted)' }}>Просрочена</span>
          </div>
        </div>
      </div>

      {/* ── "my tasks" stats bar ── */}
      {myStats && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexShrink: 0 }}>
          {[
            { label: 'Всего задач',  value: myStats.total,  color: '#1d4ed8' },
            { label: 'Завершено',    value: myStats.done,   color: '#16a34a' },
            { label: 'В работе',     value: myStats.active, color: '#2563eb' },
            { label: 'Просрочено',   value: myStats.overdue,color: myStats.overdue > 0 ? '#ef4444' : '#6b7280' },
          ].map((s) => (
            <div key={s.label} style={{ padding: '8px 16px', background: '#fff', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.value}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.label}</span>
            </div>
          ))}
          {myStats.total === 0 && (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
              У вас нет назначенных задач
            </div>
          )}
        </div>
      )}

      {/* ── gantt body ── */}
      {rows.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 60, flex: 1 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📅</div>
          {selProj === 'mine'
            ? <div>У вас нет назначенных задач</div>
            : <div>Нет задач для отображения</div>}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden', flex: 1, minHeight: 0 }}>
          <div ref={containerRef} style={{ overflow: 'auto', height: '100%' }}>
            <div style={{ display: 'flex', minWidth: LEFT_W + totalWidth, minHeight: '100%' }}>

              {/* ── Left panel (sticky) ── */}
              <div style={{
                width: LEFT_W, flexShrink: 0,
                position: 'sticky', left: 0, zIndex: 20,
                background: '#fff', borderRight: '2px solid var(--border)',
              }}>
                <div style={{
                  height: HDR_H, display: 'flex', alignItems: 'center', paddingLeft: 16,
                  background: '#f1f5f9', borderBottom: '2px solid var(--border)',
                  position: 'sticky', top: 0, zIndex: 21,
                  fontWeight: 700, fontSize: 13, color: 'var(--primary)',
                }}>
                  Проект / Задача
                </div>

                {rows.map((row) => (
                  <div key={row.key} style={{
                    height: ROW_H, borderBottom: '1px solid #f0f2f5',
                    display: 'flex', alignItems: 'center',
                    background: row.type === 'project' ? '#f8fafc' : '#fff',
                  }}>
                    {row.type === 'project' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px', width: '100%', overflow: 'hidden' }}>
                        <button onClick={() => toggle(row.p.project_id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', fontSize: 11, width: 18, flexShrink: 0 }}>
                          {row.isCollapsed ? '▶' : '▼'}
                        </button>
                        <div style={{ flex: 1, overflow: 'hidden', cursor: 'pointer' }}
                          onClick={() => navigate(`/projects/${row.p.project_id}`)}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {row.p.name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
                            <span>{row.count} задач</span>
                            <span style={{ fontWeight: 600, color: row.prog >= 70 ? '#16a34a' : row.prog >= 30 ? '#d97706' : '#6b7280' }}>
                              {row.prog}%
                            </span>
                          </div>
                        </div>
                        {['admin','manager'].includes(user?.role) && (
                          <button onClick={() => loadReport(row.p.project_id)}
                            style={{ background: '#eff6ff', border: 'none', borderRadius: 4, padding: '2px 6px', fontSize: 10, cursor: 'pointer', color: '#1d4ed8', flexShrink: 0 }}
                            title="AI-отчёт по проекту">🤖</button>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', padding: '0 10px 0 30px', width: '100%', overflow: 'hidden', cursor: 'pointer' }}
                        onClick={() => navigate(`/tasks/${row.t.task_id}`)}>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {row.t.name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
                            <span style={{ color: PRIORITY[row.t.priority] || '#6b7280' }}>●</span>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {row.t.employee_id ? (empMap[row.t.employee_id]?.full_name?.split(' ')[0] || '—') : '—'}
                            </span>
                            {(!row.t.date_start || !row.t.date_end) && (
                              <span style={{ color: '#f59e0b', fontSize: 10, flexShrink: 0 }}>⚠ нет дат</span>
                            )}
                          </div>
                        </div>
                        {['admin','manager'].includes(user?.role) && (
                          <button
                            onClick={(e) => { e.stopPropagation(); loadRecommend(row.t.task_id) }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 14, padding: '0 2px', flexShrink: 0 }}
                            title="Назначить исполнителя (ИИ)">👤</button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* ── Timeline panel ── */}
              <div style={{ flex: 1, position: 'relative', minWidth: totalWidth }}>

                {/* Header */}
                <div style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f1f5f9', borderBottom: '2px solid var(--border)' }}>
                  <div style={{ height: 28, position: 'relative', borderBottom: '1px solid #e2e8f0' }}>
                    {months.map((m, i) => (
                      <div key={i} style={{
                        position: 'absolute', left: m.x, width: m.w, height: 28,
                        display: 'flex', alignItems: 'center', paddingLeft: 8,
                        fontSize: 11, fontWeight: 700, color: 'var(--primary)',
                        borderRight: '1px solid #e2e8f0', overflow: 'hidden', whiteSpace: 'nowrap',
                      }}>
                        {m.w > 40 ? m.label : ''}
                      </div>
                    ))}
                  </div>
                  <div style={{ height: 28, position: 'relative' }}>
                    {subs.map((s, i) => (
                      <div key={i} style={{
                        position: 'absolute', left: s.x, width: s.w, height: 28,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, color: s.weekend ? '#ef4444' : '#6b7280',
                        borderRight: '1px solid #e5e7eb',
                        background: s.weekend ? '#fef2f2' : 'transparent',
                        overflow: 'hidden',
                      }}>
                        {s.w >= 20 ? s.label : ''}
                      </div>
                    ))}
                    <div style={{ position: 'absolute', left: todayX, top: 0, bottom: 0, width: 2, background: '#ef4444', zIndex: 2 }} />
                  </div>
                </div>

                {/* Bars */}
                <div style={{ position: 'relative' }}>
                  <div style={{
                    position: 'absolute', left: todayX, top: 0, bottom: 0, width: 2,
                    background: '#ef4444', opacity: 0.45, zIndex: 4, pointerEvents: 'none',
                  }} />

                  {rows.map((row) => {
                    const isOverdue = row.type === 'task'
                      && row.t.status !== 'completed'
                      && row.t.date_end
                      && d0(row.t.date_end) < today
                    const isMyTask = row.type === 'task' && row.t.employee_id === myEmpId

                    return (
                      <div key={row.key} style={{
                        height: ROW_H, borderBottom: '1px solid #f0f2f5', position: 'relative',
                        background: row.type === 'project'
                          ? '#f8fafc'
                          : isOverdue ? '#fff5f5'
                          : isMyTask && selProj !== 'mine' ? '#f0fdf4'
                          : '#fff',
                      }}>
                        {/* Weekend shading */}
                        {zoom === 'day' && subs.filter((s) => s.weekend).map((s, i) => (
                          <div key={i} style={{ position: 'absolute', left: s.x, width: s.w, top: 0, bottom: 0, background: '#fef2f2', opacity: 0.4, pointerEvents: 'none' }} />
                        ))}

                        {/* Project bar */}
                        {row.type === 'project' && (() => {
                          const p = row.p
                          if (!p.date_start && !p.date_end) return null
                          const s = p.date_start ? new Date(p.date_start) : today
                          const e = p.date_end   ? new Date(p.date_end)   : addDays(today, 30)
                          const x = getX(s), w = getW(s, e)
                          return (
                            <div
                              style={{ position: 'absolute', left: x, top: 10, height: ROW_H - 20, width: w, background: PROJECT_COLOR, borderRadius: 5, overflow: 'hidden', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,.18)' }}
                              onMouseEnter={(ev) => setTooltip({ x: ev.clientX, y: ev.clientY, lines: [p.name, `${fmtFull(s)} → ${fmtFull(e)}`, `Прогресс: ${row.prog}%`] })}
                              onMouseLeave={() => setTooltip(null)}
                              onClick={() => navigate(`/projects/${p.project_id}`)}
                            >
                              <div style={{ width: `${row.prog}%`, height: '100%', background: '#60a5fa', opacity: 0.55 }} />
                              {w > 50 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', paddingLeft: 8, fontSize: 11, color: '#fff', fontWeight: 700 }}>{row.prog}%</div>}
                            </div>
                          )
                        })()}

                        {/* Task bar */}
                        {row.type === 'task' && (() => {
                          const t = row.t
                          if (!t.date_start || !t.date_end) return (
                            <div style={{ position: 'absolute', left: todayX + 4, top: 12, height: ROW_H - 24, padding: '0 8px', background: '#f3f4f6', border: '1px dashed #d1d5db', borderRadius: 4, display: 'flex', alignItems: 'center', fontSize: 10, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                              нет дат
                            </div>
                          )
                          const st = STATUS[t.status] || STATUS.new
                          const x  = getX(new Date(t.date_start))
                          const w  = getW(new Date(t.date_start), new Date(t.date_end))
                          const emp = t.employee_id ? empMap[t.employee_id] : null
                          return (
                            <div
                              style={{ position: 'absolute', left: x, top: 7, height: ROW_H - 14, width: w, background: isOverdue ? '#fee2e2' : st.bg, border: `1.5px solid ${isOverdue ? '#ef4444' : st.color}`, borderRadius: 5, overflow: 'hidden', cursor: 'pointer', boxShadow: isOverdue ? '0 0 0 1px #ef4444' : '0 1px 3px rgba(0,0,0,.1)' }}
                              onMouseEnter={(ev) => setTooltip({ x: ev.clientX, y: ev.clientY, lines: [t.name, `${STATUS[t.status]?.label || t.status}`, `Прогресс: ${t.progress_percent}%`, `${fmtShort(t.date_start)} → ${fmtShort(t.date_end)}`, emp ? `Исполнитель: ${emp.full_name}` : 'Исполнитель: не назначен', isOverdue ? '⚠ Просрочена!' : ''].filter(Boolean) })}
                              onMouseLeave={() => setTooltip(null)}
                              onClick={() => navigate(`/tasks/${t.task_id}`)}
                            >
                              <div style={{ width: `${t.progress_percent}%`, height: '100%', background: st.color, opacity: 0.25 }} />
                              {w > 36 && (
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', paddingLeft: 6, fontSize: 10, color: isOverdue ? '#dc2626' : st.color, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                                  {t.progress_percent}%{isOverdue ? ' ⚠' : ''}
                                  {w > 90 && emp ? ` · ${emp.full_name.split(' ')[0]}` : ''}
                                </div>
                              )}
                            </div>
                          )
                        })()}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tooltip ── */}
      {tooltip && (
        <div style={{ position: 'fixed', left: tooltip.x + 14, top: tooltip.y - 8, background: '#1e293b', color: '#fff', borderRadius: 8, padding: '10px 14px', fontSize: 12, zIndex: 9999, pointerEvents: 'none', maxWidth: 300, boxShadow: '0 6px 20px rgba(0,0,0,.35)', lineHeight: 1.7 }}>
          {tooltip.lines.map((l, i) => (
            <div key={i} style={{ fontWeight: i === 0 ? 700 : 400, fontSize: i === 0 ? 13 : 12 }}>{l}</div>
          ))}
        </div>
      )}

      {/* ── AI Report modal ── */}
      {aiReport && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          onClick={(e) => { if (e.target === e.currentTarget) { setAiReport(null); setRepProj(null) } }}>
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 700, maxHeight: '82vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--primary)' }}>🤖 AI-отчёт — {repProj?.name}</h2>
              <button onClick={() => { setAiReport(null); setRepProj(null) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: 'var(--text-muted)', lineHeight: 1 }}>✕</button>
            </div>
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
              {aiReport === 'loading' ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Анализируем проект...</div>
              ) : (
                <>
                  {aiReport.is_delayed && (
                    <div style={{ background: '#fff3cd', border: '1px solid #ffc107', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#856404' }}>
                      ⚠️ Прогнозируется задержка. Прогноз завершения: <strong>{aiReport.predicted_end_date}</strong>
                    </div>
                  )}
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, monospace', fontSize: 13, lineHeight: 1.8, margin: 0, color: '#1e293b' }}>
                    {aiReport.report}
                  </pre>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── AI Recommend modal ── */}
      {recommend && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          onClick={(e) => { if (e.target === e.currentTarget) setRecommend(null) }}>
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 560, maxHeight: '75vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--primary)' }}>👤 Рекомендации ИИ</h2>
              <button onClick={() => setRecommend(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: 'var(--text-muted)', lineHeight: 1 }}>✕</button>
            </div>
            <div style={{ padding: 8, overflowY: 'auto', flex: 1 }}>
              {!recommend.list ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Анализируем нагрузку...</div>
              ) : recommend.list.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Нет данных</div>
              ) : recommend.list.map((emp, i) => (
                <div key={emp.employee_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderBottom: '1px solid #f0f0f0', background: i === 0 ? '#f0fdf4' : '#fff' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, background: i === 0 ? '#16a34a' : i === 1 ? '#2563eb' : i === 2 ? '#d97706' : '#6b7280', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{emp.full_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{emp.department_code ? `[${emp.department_code}] ` : ''}{emp.position || '—'}</div>
                    <div style={{ fontSize: 11, display: 'flex', gap: 10, marginTop: 2 }}>
                      <span style={{ color: '#f59e0b' }}>★ {Number(emp.rating).toFixed(1)}</span>
                      <span style={{ color: emp.active_tasks >= 4 ? '#dc2626' : '#6b7280' }}>{emp.active_tasks} акт. задач</span>
                    </div>
                  </div>
                  <button disabled={assigning === recommend.taskId} onClick={() => assignEmployee(recommend.taskId, emp.employee_id)} className="btn btn-primary btn-sm" style={{ fontSize: 11 }}>Назначить</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
