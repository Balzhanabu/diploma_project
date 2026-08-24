import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../api/axios'

const STATUS_LABEL = { pending: 'Ожидает', approved: 'Одобрена', rejected: 'Отклонена', issued: 'Выдано' }
const STATUS_BADGE = { pending: 'badge-review', approved: 'badge-progress', rejected: 'badge-high', issued: 'badge-done' }

export default function MaterialRequestsPage() {
  const { user } = useSelector((s) => s.auth)
  const [requests, setRequests] = useState([])
  const [materials, setMaterials] = useState([])
  const [tasks, setTasks] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ material_id: '', quantity: '', reason: '', task_id: '' })
  const [reviewModal, setReviewModal] = useState(null)
  const [reviewForm, setReviewForm] = useState({ status: 'approved', comment: '' })
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')

  const isManager = ['admin', 'manager'].includes(user?.role)

  useEffect(() => {
    api.get('/material-requests').then((r) => setRequests(r.data))
    api.get('/materials').then((r) => setMaterials(r.data))
    api.get('/tasks').then((r) => setTasks(r.data))
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const { data } = await api.post('/material-requests', {
        material_id: parseInt(form.material_id),
        quantity: parseFloat(form.quantity),
        reason: form.reason || null,
        task_id: form.task_id ? parseInt(form.task_id) : null,
      })
      setRequests([data, ...requests])
      setShowForm(false)
      setForm({ material_id: '', quantity: '', reason: '', task_id: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleReview = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.patch(`/material-requests/${reviewModal}/review`, reviewForm)
      setRequests(requests.map((r) => r.request_id === reviewModal ? data : r))
      setReviewModal(null)
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка')
    }
  }

  const filtered = filter === 'all' ? requests : requests.filter((r) => r.status === filter)

  return (
    <div>
      <div className="page-header">
        <h1>Заявки на материалы</h1>
        {!isManager && (
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Отмена' : '+ Новая заявка'}
          </button>
        )}
      </div>

      {/* Форма создания (только для инженеров) */}
      {showForm && !isManager && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 14 }}>Подать заявку на материал</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Материал *</label>
                <select value={form.material_id} onChange={(e) => setForm({ ...form, material_id: e.target.value })} required>
                  <option value="">— Выбрать —</option>
                  {materials.map((m) => <option key={m.material_id} value={m.material_id}>{m.name} ({m.unit})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Количество *</label>
                <input type="number" min="0.01" step="0.01" value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Задача (необязательно)</label>
                <select value={form.task_id} onChange={(e) => setForm({ ...form, task_id: e.target.value })}>
                  <option value="">— Без задачи —</option>
                  {tasks.map((t) => <option key={t.task_id} value={t.task_id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Причина / обоснование</label>
                <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Зачем нужен материал..." />
              </div>
            </div>
            {error && <div className="error-msg">{error}</div>}
            <button type="submit" className="btn btn-primary btn-sm">Подать заявку</button>
          </form>
        </div>
      )}

      {/* Фильтры */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {['all', 'pending', 'approved', 'issued', 'rejected'].map((s) => {
          const cnt = s === 'all' ? requests.length : requests.filter((r) => r.status === s).length
          return (
            <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(s)}>
              {s === 'all' ? 'Все' : STATUS_LABEL[s]} {cnt > 0 && `(${cnt})`}
            </button>
          )
        })}
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Материал</th>
              <th>Кол-во</th>
              {isManager && <th>Сотрудник</th>}
              <th>Задача</th>
              <th>Причина</th>
              <th>Статус</th>
              <th>Дата</th>
              {isManager && <th>Действие</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.request_id}>
                <td style={{ fontWeight: 500 }}>{r.material?.name}</td>
                <td>{r.quantity} {r.material?.unit}</td>
                {isManager && <td style={{ fontSize: 13 }}>{r.employee?.full_name}</td>}
                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {r.task_id ? `#${r.task_id}` : '—'}
                </td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 200 }}>
                  {r.reason || '—'}
                </td>
                <td>
                  <span className={`badge ${STATUS_BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  {r.manager_comment && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {r.manager_comment}
                    </div>
                  )}
                </td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {new Date(r.created_at).toLocaleDateString('ru-RU')}
                </td>
                {isManager && (
                  <td>
                    {r.status === 'pending' && (
                      <button className="btn btn-secondary btn-sm"
                        onClick={() => { setReviewModal(r.request_id); setReviewForm({ status: 'approved', comment: '' }) }}>
                        Рассмотреть
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={isManager ? 8 : 6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                Заявок нет
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Модальное окно рассмотрения заявки */}
      {reviewModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div className="card" style={{ width: 420, margin: 0 }}>
            <h3 style={{ marginBottom: 16 }}>Рассмотрение заявки</h3>
            <form onSubmit={handleReview}>
              <div className="form-group">
                <label>Решение *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button"
                    className={`btn btn-sm ${reviewForm.status === 'approved' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setReviewForm({ ...reviewForm, status: 'approved' })}
                    style={{ flex: 1 }}>
                    Одобрить и выдать
                  </button>
                  <button type="button"
                    className={`btn btn-sm ${reviewForm.status === 'rejected' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setReviewForm({ ...reviewForm, status: 'rejected' })}
                    style={{ flex: 1, background: reviewForm.status === 'rejected' ? '#dc2626' : '' }}>
                    Отклонить
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>Комментарий</label>
                <textarea rows={3} value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Необязательно..." />
              </div>
              {error && <div className="error-msg">{error}</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Подтвердить</button>
                <button type="button" className="btn btn-secondary" onClick={() => setReviewModal(null)}>Отмена</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
