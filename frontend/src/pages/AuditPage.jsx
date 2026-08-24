import { useEffect, useState } from 'react'
import api from '../api/axios'

const ACTION_COLOR = {
  CREATE: '#16a34a', UPDATE: '#2563eb', DELETE: '#dc2626',
  LOGIN: '#7c3aed', UPLOAD: '#0891b2',
  REQUEST_APPROVED: '#16a34a', REQUEST_REJECTED: '#dc2626',
}

export default function AuditPage() {
  const [logs, setLogs] = useState([])
  const [filterEntity, setFilterEntity] = useState('')
  const [filterAction, setFilterAction] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const params = {}
    if (filterEntity) params.entity_type = filterEntity
    if (filterAction) params.action = filterAction
    api.get('/audit', { params }).then((r) => { setLogs(r.data); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const entities = [...new Set(logs.map((l) => l.entity_type).filter(Boolean))]
  const actions = [...new Set(logs.map((l) => l.action))]

  return (
    <div>
      <div className="page-header">
        <h1>Журнал аудита</h1>
        <button className="btn btn-secondary btn-sm" onClick={load}>Обновить</button>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label style={{ fontSize: 12 }}>Объект</label>
          <select value={filterEntity} onChange={(e) => setFilterEntity(e.target.value)} style={{ minWidth: 160 }}>
            <option value="">Все объекты</option>
            {entities.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label style={{ fontSize: 12 }}>Действие</label>
          <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} style={{ minWidth: 160 }}>
            <option value="">Все действия</option>
            {actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-primary btn-sm" onClick={load}>Применить</button>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th style={{ width: 160 }}>Дата и время</th>
              <th>Действие</th>
              <th>Объект</th>
              <th>ID</th>
              <th>Пользователь</th>
              <th>Детали</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>Загрузка...</td></tr>
            )}
            {!loading && logs.map((l) => {
              const color = ACTION_COLOR[l.action] || '#6b7280'
              let details = ''
              try { details = l.details ? JSON.stringify(JSON.parse(l.details), null, 0) : '' } catch { details = l.details || '' }
              return (
                <tr key={l.log_id}>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(l.created_at).toLocaleString('ru-RU')}
                  </td>
                  <td>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
                      background: color + '22', color,
                    }}>{l.action}</span>
                  </td>
                  <td style={{ fontSize: 13 }}>{l.entity_type || '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{l.entity_id || '—'}</td>
                  <td style={{ fontSize: 13 }}>{l.user_id ? `#${l.user_id}` : '—'}</td>
                  <td style={{ fontSize: 11, color: 'var(--text-muted)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    title={details}>{details}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{l.ip_address || '—'}</td>
                </tr>
              )
            })}
            {!loading && logs.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>Записей нет</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
