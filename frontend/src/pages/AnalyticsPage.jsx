import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../api/axios'
import EmployeeSearchSelect from '../components/EmployeeSearchSelect'

// ── helpers ────────────────────────────────────────────────────────────
const fmtMoney = (n) =>
  Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₸'

const REC_STYLE = {
  danger:  { bg: '#fef2f2', border: '#fca5a5', icon: '🔴', color: '#991b1b' },
  warning: { bg: '#fffbeb', border: '#fcd34d', icon: '🟡', color: '#92400e' },
  info:    { bg: '#eff6ff', border: '#93c5fd', icon: '🔵', color: '#1e40af' },
  success: { bg: '#f0fdf4', border: '#86efac', icon: '🟢', color: '#166534' },
}

const RISK_STYLE = {
  green:  { bg: '#f0fdf4', color: '#166534', label: 'Низкий' },
  orange: { bg: '#fffbeb', color: '#92400e', label: 'Средний' },
  red:    { bg: '#fef2f2', color: '#991b1b', label: 'Высокий' },
}

const PRIORITY_LABEL = { high: 'Высокий', medium: 'Средний', low: 'Низкий' }

function StatCard({ label, value, sub, color = 'var(--primary)' }) {
  return (
    <div style={{ padding: '14px 18px', background: '#f8fafc', borderRadius: 10, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function ProgressBar({ pct, color = '#2563eb', height = 8 }) {
  return (
    <div style={{ background: '#e5e7eb', borderRadius: 99, height, overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: color, borderRadius: 99, transition: 'width .4s' }} />
    </div>
  )
}

function RecommendationList({ items }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map((r, i) => {
        const s = REC_STYLE[r.type] || REC_STYLE.info
        return (
          <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 14px', background: s.bg, border: `1px solid ${s.border}`, borderRadius: 8 }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>{s.icon}</span>
            <span style={{ fontSize: 13, color: s.color, lineHeight: 1.5 }}>{r.text}</span>
          </div>
        )
      })}
    </div>
  )
}

// ── Existing project result ────────────────────────────────────────────
function ExistingResult({ r }) {
  const [showText, setShowText] = useState(false)

  const completionPct = r.total_tasks ? Math.round(r.completed_tasks / r.total_tasks * 100) : 0
  const progressColor = r.is_delayed ? '#ef4444' : '#16a34a'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px', background: r.is_delayed ? '#fef2f2' : '#f0fdf4', borderRadius: 12, border: `1px solid ${r.is_delayed ? '#fca5a5' : '#86efac'}` }}>
        <span style={{ fontSize: 32 }}>{r.is_delayed ? '🔴' : r.completed_tasks === r.total_tasks ? '🟢' : '🟡'}</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--primary)' }}>{r.project_name}</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
            {r.is_delayed
              ? `Задержка на ${r.delay_days} дн. — прогноз: ${r.predicted_end_date}`
              : r.completed_tasks === r.total_tasks
              ? 'Проект завершён'
              : `Прогноз завершения: ${r.predicted_end_date}`}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <StatCard label="Задач всего" value={r.total_tasks} />
        <StatCard label="Завершено" value={`${completionPct}%`} sub={`${r.completed_tasks} из ${r.total_tasks}`} color="#16a34a" />
        <StatCard label="Ср. прогресс" value={`${r.avg_progress}%`} color="#2563eb" />
        <StatCard label="Осталось дней" value={r.estimated_remaining_days} sub={`ср. ${r.avg_task_duration} дн./задача`} color={r.is_delayed ? '#ef4444' : '#7c3aed'} />
      </div>

      {/* Progress */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ fontWeight: 700, marginBottom: 14 }}>Прогресс выполнения</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <div style={{ flex: 1 }}><ProgressBar pct={completionPct} color={progressColor} height={10} /></div>
          <span style={{ fontSize: 13, fontWeight: 700, color: progressColor, width: 40 }}>{completionPct}%</span>
        </div>
        {r.ideal_progress != null && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            Идеальный прогресс по плану: {r.ideal_progress}%
            {completionPct < r.ideal_progress - 5 && <span style={{ color: '#ef4444', marginLeft: 6 }}>▼ отставание</span>}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {r.task_breakdown.map((b) => (
            <div key={b.status} style={{ textAlign: 'center', padding: '8px 6px', background: b.color + '12', borderRadius: 8, border: `1px solid ${b.color}30` }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: b.color }}>{b.count}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{b.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Team load */}
      {r.team_load.length > 0 && (
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ fontWeight: 700, marginBottom: 12 }}>Нагрузка команды</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {r.team_load.map((m) => {
              const pct = m.total_tasks ? Math.round(m.completed / m.total_tasks * 100) : 0
              const isOver = m.active >= 3
              return (
                <div key={m.employee_id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: isOver ? '#fee2e2' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: isOver ? '#dc2626' : '#2563eb', flexShrink: 0 }}>
                    {m.full_name.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.full_name}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0, marginLeft: 8 }}>
                        {m.active} акт. / {m.total_tasks} всего
                        {isOver && <span style={{ color: '#ef4444', marginLeft: 4 }}>⚠</span>}
                      </span>
                    </div>
                    <ProgressBar pct={pct} color={isOver ? '#ef4444' : '#16a34a'} height={5} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Delayed tasks */}
      {r.delayed_tasks.length > 0 && (
        <div className="card" style={{ marginBottom: 0, borderLeft: '3px solid #ef4444' }}>
          <div style={{ fontWeight: 700, marginBottom: 10, color: '#dc2626' }}>⚠ Просроченные задачи ({r.delayed_tasks.length})</div>
          {r.delayed_tasks.map((t) => (
            <div key={t.task_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f0f0f0', fontSize: 13 }}>
              <span style={{ fontWeight: 500 }}>{t.name}</span>
              <span style={{ color: '#ef4444', fontWeight: 600, flexShrink: 0, marginLeft: 12 }}>+{t.days_overdue} дн.</span>
            </div>
          ))}
        </div>
      )}

      {/* Unassigned tasks */}
      {r.unassigned_tasks.length > 0 && (
        <div className="card" style={{ marginBottom: 0, borderLeft: '3px solid #f59e0b' }}>
          <div style={{ fontWeight: 700, marginBottom: 10, color: '#d97706' }}>👤 Без исполнителя ({r.unassigned_tasks.length})</div>
          {r.unassigned_tasks.slice(0, 5).map((t) => (
            <div key={t.task_id} style={{ fontSize: 13, padding: '4px 0', color: 'var(--text-muted)' }}>
              • {t.name}
            </div>
          ))}
          {r.unassigned_tasks.length > 5 && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>...ещё {r.unassigned_tasks.length - 5}</div>}
        </div>
      )}

      {/* Recommendations */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>💡 Рекомендации ИИ</div>
        <RecommendationList items={r.recommendations} />
      </div>

      {/* Full text report */}
      <div className="card" style={{ marginBottom: 0 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => setShowText(!showText)}>
          {showText ? '▲ Свернуть текстовый отчёт' : '▼ Полный текстовый отчёт'}
        </button>
        {showText && (
          <pre style={{ marginTop: 12, fontSize: 12, lineHeight: 1.7, fontFamily: 'monospace', whiteSpace: 'pre-wrap', color: '#374151' }}>
            {r.report}
          </pre>
        )}
      </div>
    </div>
  )
}

// ── Hypothetical project result ────────────────────────────────────────
function HypoResult({ r }) {
  const rs = RISK_STYLE[r.risk_color] || RISK_STYLE.orange

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Header */}
      <div style={{ padding: '16px 20px', background: '#eff6ff', borderRadius: 12, border: '1px solid #bfdbfe' }}>
        <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--primary)', marginBottom: 4 }}>
          🤖 {r.name}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Прогноз на основе {r.historical_tasks_count} исторических задач
          {r.data_quality === 'estimated' && <span style={{ color: '#f59e0b', marginLeft: 6 }}>• Недостаточно данных — используются средние оценки</span>}
        </div>
      </div>

      {/* Feasibility + key stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <StatCard
          label="Длительность проекта"
          value={`${r.estimated_project_days} дн.`}
          sub={`≈ ${r.estimated_task_duration_days} дн. на задачу`}
          color="#2563eb"
        />
        <StatCard
          label="Прогноз завершения"
          value={r.predicted_end_date}
          sub={r.deadline_date ? (r.is_feasible ? `✅ Буфер: ${r.feasibility_gap_days} дн.` : `❌ Не успеть (нужно +${-r.feasibility_gap_days} дн.)`) : 'Дедлайн не задан'}
          color={r.is_feasible ? '#16a34a' : '#ef4444'}
        />
        <div style={{ padding: '14px 18px', background: rs.bg, borderRadius: 10, border: `1px solid ${rs.color}40` }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Уровень риска</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: rs.color }}>{rs.label}</div>
          <div style={{ fontSize: 11, color: rs.color, marginTop: 2 }}>{r.risk_factors.length} факторов</div>
        </div>
      </div>

      {/* Budget */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ fontWeight: 700, marginBottom: 14 }}>💰 Оценка бюджета</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {[
            { label: 'Трудозатраты', value: fmtMoney(r.estimated_labor_cost), color: '#7c3aed' },
            { label: 'Материалы', value: fmtMoney(r.estimated_material_cost), color: '#0891b2' },
            { label: 'Итого', value: fmtMoney(r.estimated_total_cost), color: '#1d4ed8' },
          ].map((b) => (
            <div key={b.label} style={{ textAlign: 'center', padding: '12px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>{b.label}</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: b.color }}>{b.value}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
          * Оценка: ставки сотрудников × {r.estimated_project_days} дн. × {r.team_size} чел. + средняя цена материалов
        </div>
      </div>

      {/* Revenue */}
      <div className="card" style={{ marginBottom: 0, borderLeft: `3px solid ${r.profit >= 0 ? '#16a34a' : '#ef4444'}` }}>
        <div style={{ fontWeight: 700, marginBottom: 14 }}>
          {r.profit >= 0 ? '📈 Доходность проекта' : '📉 Убыточность проекта'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {[
            {
              label: r.contract_value ? 'Сумма контракта' : 'Рекомендуемая цена',
              value: fmtMoney(r.contract_value ?? r.recommended_price),
              color: '#1d4ed8',
              sub: r.contract_value ? null : `рекомендация (наценка 30%)`,
            },
            {
              label: 'Себестоимость',
              value: fmtMoney(r.estimated_total_cost),
              color: '#6b7280',
              sub: 'труд + материалы',
            },
            {
              label: r.profit >= 0 ? 'Прибыль' : 'Убыток',
              value: (r.profit >= 0 ? '+' : '') + fmtMoney(r.profit),
              color: r.profit >= 0 ? '#16a34a' : '#ef4444',
              sub: null,
            },
            {
              label: 'Маржа / ROI',
              value: `${r.margin_pct}% / ${r.roi_pct}%`,
              color: r.margin_pct >= 20 ? '#16a34a' : r.margin_pct >= 10 ? '#f59e0b' : '#ef4444',
              sub: 'маржа / возврат на затраты',
            },
          ].map((b) => (
            <div key={b.label} style={{ textAlign: 'center', padding: '12px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>{b.label}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: b.color }}>{b.value}</div>
              {b.sub && <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>{b.sub}</div>}
            </div>
          ))}
        </div>
        {!r.contract_value && (
          <div style={{ marginTop: 10, padding: '8px 12px', background: '#eff6ff', borderRadius: 6, fontSize: 12, color: '#1e40af' }}>
            💡 Сумма контракта не задана. Укажите её в форме для точного расчёта прибыли, маржи и ROI.
          </div>
        )}
      </div>

      {/* Risk factors */}
      {r.risk_factors.length > 0 && (
        <div className="card" style={{ marginBottom: 0, borderLeft: `3px solid ${rs.color}` }}>
          <div style={{ fontWeight: 700, marginBottom: 10, color: rs.color }}>⚠ Факторы риска</div>
          {r.risk_factors.map((f, i) => (
            <div key={i} style={{ fontSize: 13, padding: '5px 0', borderBottom: '1px solid #f0f0f0', color: '#374151' }}>• {f}</div>
          ))}
        </div>
      )}

      {/* Milestones */}
      {r.milestones.length > 0 && (
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ fontWeight: 700, marginBottom: 14 }}>📅 Контрольные точки</div>
          <div style={{ position: 'relative', paddingLeft: 24 }}>
            <div style={{ position: 'absolute', left: 10, top: 6, bottom: 6, width: 2, background: '#e5e7eb' }} />
            {r.milestones.map((m, i) => (
              <div key={i} style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: i < r.milestones.length - 1 ? 16 : 0 }}>
                <div style={{ position: 'absolute', left: -18, width: 18, height: 18, borderRadius: '50%', background: i === 0 ? '#2563eb' : i === r.milestones.length - 1 ? '#16a34a' : '#e5e7eb', border: '2px solid #fff', boxShadow: '0 0 0 2px #2563eb30', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>
                </div>
                <div style={{ paddingLeft: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{m.icon} {m.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.date} · день {m.day}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended team */}
      {r.recommended_team.length > 0 && (
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ fontWeight: 700, marginBottom: 12 }}>👥 Рекомендуемая команда (топ по рейтингу + нагрузке)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {r.recommended_team.map((e, i) => (
              <div key={e.employee_id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px',
                background: i < r.team_size ? '#f0fdf4' : '#f8fafc',
                borderRadius: 8, border: `1px solid ${i < r.team_size ? '#86efac' : 'var(--border)'}`,
              }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: i < r.team_size ? '#dcfce7' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: i < r.team_size ? '#16a34a' : '#2563eb', flexShrink: 0 }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{e.full_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {e.position || '—'}
                    {e.department_code && <span style={{ marginLeft: 6, color: '#1d4ed8', fontWeight: 600 }}>[{e.department_code}]</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: 12, color: '#f59e0b', fontWeight: 600 }}>★ {e.rating}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{e.active_tasks} акт.</span>
                  {e.hourly_rate > 0 && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{Number(e.hourly_rate).toLocaleString('ru-RU')} ₸/ч</span>}
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#7c3aed' }}>score {e.score}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
            Зелёным — рекомендуемые {r.team_size} чел. под указанный размер команды
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="card" style={{ marginBottom: 0 }}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>💡 Рекомендации ИИ</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {r.recommendations.map((rec, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8 }}>
              <span style={{ flexShrink: 0, fontWeight: 700, color: '#2563eb' }}>{i + 1}.</span>
              <span style={{ fontSize: 13, color: '#1e40af', lineHeight: 1.5 }}>{rec}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const { user } = useSelector((s) => s.auth)
  const [tab, setTab] = useState('existing')

  // existing project
  const [projects, setProjects] = useState([])
  const [selProject, setSelProject] = useState('')
  const [exResult, setExResult] = useState(null)
  const [exLoading, setExLoading] = useState(false)
  const [exError, setExError] = useState('')

  // hypothetical
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [hypoForm, setHypoForm] = useState({
    name: '', description: '', priority: 'medium',
    num_tasks: 10, num_material_types: 3,
    team_size: 3, deadline_days: '', manager_id: '', contract_value: '',
  })
  const [hypoResult, setHypoResult] = useState(null)
  const [hypoLoading, setHypoLoading] = useState(false)
  const [hypoError, setHypoError] = useState('')

  // ratings
  const [recalcLoading, setRecalcLoading] = useState(false)
  const [recalcMsg, setRecalcMsg] = useState('')

  useEffect(() => {
    api.get('/projects').then((r) => setProjects(r.data))
    api.get('/employees').then((r) => setEmployees(r.data)).catch(() => {})
    api.get('/departments').then((r) => setDepartments(r.data)).catch(() => {})
  }, [])

  const handleAnalyzeExisting = async () => {
    if (!selProject) return
    setExLoading(true); setExError(''); setExResult(null)
    try {
      const { data } = await api.get(`/analytics/predict/project/${selProject}/report`)
      setExResult(data)
    } catch (e) {
      setExError(e.response?.data?.detail || 'Ошибка анализа')
    } finally {
      setExLoading(false)
    }
  }

  const handleAnalyzeHypo = async (e) => {
    e.preventDefault()
    setHypoLoading(true); setHypoError(''); setHypoResult(null)
    try {
      const payload = {
        ...hypoForm,
        num_tasks: parseInt(hypoForm.num_tasks) || 10,
        num_material_types: parseInt(hypoForm.num_material_types) || 3,
        team_size: parseInt(hypoForm.team_size) || 3,
        deadline_days: hypoForm.deadline_days ? parseInt(hypoForm.deadline_days) : null,
        manager_id: hypoForm.manager_id ? parseInt(hypoForm.manager_id) : null,
        contract_value: hypoForm.contract_value ? parseFloat(hypoForm.contract_value) : null,
      }
      const { data } = await api.post('/analytics/predict/hypothetical', payload)
      setHypoResult(data)
    } catch (e) {
      setHypoError(e.response?.data?.detail || 'Ошибка прогноза')
    } finally {
      setHypoLoading(false)
    }
  }

  const handleRecalc = async () => {
    setRecalcLoading(true); setRecalcMsg('')
    try {
      const { data } = await api.post('/analytics/recalculate-ratings')
      setRecalcMsg(data.message)
    } finally {
      setRecalcLoading(false)
    }
  }

  const hf = (k, v) => setHypoForm((f) => ({ ...f, [k]: v }))

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24 }}>
        <h1>Аналитика и ИИ-прогнозирование</h1>
        {user?.role === 'admin' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {recalcMsg && <span style={{ fontSize: 13, color: '#16a34a' }}>{recalcMsg}</span>}
            <button className="btn btn-secondary btn-sm" onClick={handleRecalc} disabled={recalcLoading}>
              {recalcLoading ? 'Пересчёт...' : '🔄 Пересчитать рейтинги'}
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: '#f1f5f9', borderRadius: 10, padding: 4 }}>
        {[
          { key: 'existing', icon: '', label: 'Существующий проект' },
          { key: 'hypo',     icon: '', label: 'Новый / гипотетический проект' },
        ].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            flex: 1, padding: '10px 16px', border: 'none', borderRadius: 8, cursor: 'pointer',
            fontWeight: 600, fontSize: 14,
            background: tab === t.key ? '#fff' : 'transparent',
            color: tab === t.key ? 'var(--primary)' : 'var(--text-muted)',
            boxShadow: tab === t.key ? '0 1px 4px rgba(0,0,0,.10)' : 'none',
            transition: 'all .15s',
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Existing project ── */}
      {tab === 'existing' && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Выберите проект для анализа</div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label>Проект</label>
                <select value={selProject} onChange={(e) => { setSelProject(e.target.value); setExResult(null) }}>
                  <option value="">— Выбрать проект —</option>
                  {projects.map((p) => (
                    <option key={p.project_id} value={p.project_id}>
                      {p.name} {p.status === 'completed' ? '✅' : p.status === 'active' ? '🔄' : '📋'}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn btn-primary" style={{ padding: '9px 24px' }} onClick={handleAnalyzeExisting} disabled={!selProject || exLoading}>
                {exLoading ? '⏳ Анализ...' : '🤖 Анализировать'}
              </button>
            </div>
            {exError && <div className="error-msg" style={{ marginTop: 10 }}>{exError}</div>}
          </div>

          {!exResult && !exLoading && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>Выберите проект и нажмите «Анализировать»</div>
              <div style={{ fontSize: 13, marginTop: 6 }}>ИИ проанализирует прогресс, риски, нагрузку команды и выдаст рекомендации</div>
            </div>
          )}

          {exLoading && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>⏳</div>
              <div style={{ fontSize: 15 }}>Анализирую проект...</div>
            </div>
          )}

          {exResult && <ExistingResult r={exResult} />}
        </div>
      )}

      {/* ── Tab: Hypothetical project ── */}
      {tab === 'hypo' && (
        <div style={{ display: 'grid', gridTemplateColumns: hypoResult ? '380px 1fr' : '1fr', gap: 24 }}>

          {/* Form */}
          <div>
            <div className="card" style={{ marginBottom: 0, position: 'sticky', top: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}> Параметры нового проекта</div>
              <form onSubmit={handleAnalyzeHypo} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Название проекта</label>
                  <input value={hypoForm.name} onChange={(e) => hf('name', e.target.value)} placeholder="Например: Модернизация сети" />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Описание / суть проекта</label>
                  <textarea value={hypoForm.description} onChange={(e) => hf('description', e.target.value)} rows={3} placeholder="Что предстоит сделать..." style={{ resize: 'vertical' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Приоритет</label>
                    <select value={hypoForm.priority} onChange={(e) => hf('priority', e.target.value)}>
                      <option value="high">🔴 Высокий</option>
                      <option value="medium">🟡 Средний</option>
                      <option value="low">🟢 Низкий</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Кол-во задач</label>
                    <input type="number" min={1} max={200} value={hypoForm.num_tasks} onChange={(e) => hf('num_tasks', e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Видов материалов</label>
                    <input type="number" min={0} max={100} value={hypoForm.num_material_types} onChange={(e) => hf('num_material_types', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Размер команды (чел.)</label>
                    <input type="number" min={1} max={50} value={hypoForm.team_size} onChange={(e) => hf('team_size', e.target.value)} />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Дедлайн (дней от сегодня)</label>
                  <input type="number" min={1} value={hypoForm.deadline_days} onChange={(e) => hf('deadline_days', e.target.value)} placeholder="Оставьте пустым, если не определён" />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Сумма контракта (₸)</label>
                  <input type="number" min={0} step={1000} value={hypoForm.contract_value} onChange={(e) => hf('contract_value', e.target.value)} placeholder="Оставьте пустым — ИИ предложит цену" />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Ответственный</label>
                  <EmployeeSearchSelect
                    employees={employees}
                    departments={departments}
                    value={hypoForm.manager_id}
                    onChange={(v) => hf('manager_id', v)}
                    placeholder="— Не назначен —"
                  />
                </div>

                {hypoError && <div className="error-msg">{hypoError}</div>}

                <button type="submit" className="btn btn-primary" style={{ padding: '11px', fontSize: 14 }} disabled={hypoLoading}>
                  {hypoLoading ? '⏳ Прогнозирую...' : '🤖 Прогнозировать'}
                </button>
              </form>
            </div>
          </div>

          {/* Results */}
          {!hypoResult && !hypoLoading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-muted)', padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>✨</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>Заполните параметры и нажмите «Прогнозировать»</div>
              <div style={{ fontSize: 13, marginTop: 6, textAlign: 'center' }}>
                ИИ оценит сроки, бюджет, риски и подберёт команду<br />даже для проекта, которого ещё не существует
              </div>
            </div>
          )}

          {hypoLoading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', padding: 40 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>⏳</div>
                <div style={{ fontSize: 15 }}>Строю прогноз...</div>
              </div>
            </div>
          )}

          {hypoResult && <HypoResult r={hypoResult} />}
        </div>
      )}
    </div>
  )
}
