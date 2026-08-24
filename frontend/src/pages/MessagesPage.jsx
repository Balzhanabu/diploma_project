import { useEffect, useState, useCallback } from 'react'
import api from '../api/axios'
import EmployeeSearchSelect from '../components/EmployeeSearchSelect'

const TYPE_LABEL = { personal: 'Сотруднику', department: 'Отделу', admin: 'Администратору' }

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const today = new Date()
  const isToday = d.toDateString() === today.toDateString()
  if (isToday) return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) + ' ' +
    d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

function RecipientLabel({ msg }) {
  if (msg.recipient_type === 'personal' && msg.recipient_employee)
    return <span>{msg.recipient_employee.full_name}</span>
  if (msg.recipient_type === 'department' && msg.recipient_department)
    return <span>[{msg.recipient_department.code}] {msg.recipient_department.name}</span>
  if (msg.recipient_type === 'admin')
    return <span>Администраторы</span>
  return <span>—</span>
}

export default function MessagesPage() {
  const [tab, setTab] = useState('inbox')          // inbox | sent
  const [messages, setMessages] = useState([])
  const [selected, setSelected] = useState(null)   // полное сообщение
  const [unread, setUnread] = useState(0)
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [showCompose, setShowCompose] = useState(false)
  const [form, setForm] = useState({ subject: '', body: '', recipient_type: 'personal', recipient_employee_id: '', recipient_department_id: '' })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [replyTo, setReplyTo] = useState(null)

  const loadMessages = useCallback(() => {
    const url = tab === 'inbox' ? '/messages/inbox' : '/messages/sent'
    api.get(url).then((r) => setMessages(r.data)).catch(() => {})
    api.get('/messages/unread-count').then((r) => setUnread(r.data.unread)).catch(() => {})
  }, [tab])

  useEffect(() => {
    loadMessages()
    api.get('/employees').then((r) => setEmployees(r.data)).catch(() => {})
    api.get('/departments').then((r) => setDepartments(r.data)).catch(() => {})
  }, [loadMessages])

  const openMessage = async (msg) => {
    const { data } = await api.get(`/messages/${msg.message_id}`)
    setSelected(data)
    if (tab === 'inbox' && !msg.is_read) {
      setMessages((prev) => prev.map((m) => m.message_id === msg.message_id ? { ...m, is_read: true } : m))
      setUnread((n) => Math.max(0, n - 1))
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      const payload = {
        subject: form.subject || null,
        body: form.body,
        recipient_type: form.recipient_type,
        recipient_employee_id: form.recipient_type === 'personal' ? parseInt(form.recipient_employee_id) : null,
        recipient_department_id: form.recipient_type === 'department' ? parseInt(form.recipient_department_id) : null,
        parent_id: replyTo?.message_id || null,
      }
      await api.post('/messages', payload)
      setShowCompose(false)
      setReplyTo(null)
      setForm({ subject: '', body: '', recipient_type: 'personal', recipient_employee_id: '', recipient_department_id: '' })
      if (tab === 'sent') loadMessages()
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка отправки')
    } finally {
      setSending(false)
    }
  }

  const handleDelete = async (msgId) => {
    await api.delete(`/messages/${msgId}`)
    setMessages((prev) => prev.filter((m) => m.message_id !== msgId))
    if (selected?.message_id === msgId) setSelected(null)
  }

  const startReply = () => {
    setReplyTo(selected)
    setForm({
      subject: selected.subject ? `Re: ${selected.subject}` : 'Re: (без темы)',
      body: '',
      recipient_type: 'personal',
      recipient_employee_id: String(selected.sender.employee_id),
      recipient_department_id: '',
    })
    setShowCompose(true)
  }

  return (
    <div style={{ display: 'flex', gap: 0, height: 'calc(100vh - 48px)', overflow: 'hidden' }}>

      {/* ─── Левая панель: список ─── */}
      <div style={{ width: 340, minWidth: 280, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: '#fff' }}>

        {/* Заголовок + кнопка */}
        <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Сообщения</h2>
            <button className="btn btn-primary btn-sm" onClick={() => { setShowCompose(true); setReplyTo(null) }}>
              + Написать
            </button>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className={`btn btn-sm ${tab === 'inbox' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => { setTab('inbox'); setSelected(null) }}
            >
              Входящие {unread > 0 && <span style={{ background: '#ef4444', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 11, marginLeft: 4 }}>{unread}</span>}
            </button>
            <button
              className={`btn btn-sm ${tab === 'sent' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => { setTab('sent'); setSelected(null) }}
            >
              Отправленные
            </button>
          </div>
        </div>

        {/* Список сообщений */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {messages.length === 0 && (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
              {tab === 'inbox' ? 'Нет входящих сообщений' : 'Нет отправленных сообщений'}
            </div>
          )}
          {messages.map((msg) => {
            const isActive = selected?.message_id === msg.message_id
            const isUnread = tab === 'inbox' && !msg.is_read
            return (
              <div
                key={msg.message_id}
                onClick={() => openMessage(msg)}
                style={{
                  padding: '12px 16px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f0f0f0',
                  background: isActive ? '#eff6ff' : isUnread ? '#fafbff' : '#fff',
                  borderLeft: isActive ? '3px solid var(--primary)' : '3px solid transparent',
                  transition: 'background .12s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ fontWeight: isUnread ? 700 : 500, fontSize: 13, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {tab === 'inbox' ? msg.sender?.full_name : <RecipientLabel msg={msg} />}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDate(msg.created_at)}</span>
                </div>
                <div style={{ fontSize: 12, color: isUnread ? 'var(--primary)' : 'var(--text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {msg.subject || '(без темы)'}
                </div>
                <div style={{ fontSize: 11, color: '#aaa', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {msg.body?.slice(0, 60)}{msg.body?.length > 60 ? '…' : ''}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ─── Правая панель: детали / форма ─── */}
      <div style={{ flex: 1, overflowY: 'auto', background: '#f8fafc' }}>

        {/* Форма создания сообщения */}
        {showCompose && (
          <div style={{ padding: 24 }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                  {replyTo ? `Ответ на: ${replyTo.subject || '(без темы)'}` : 'Новое сообщение'}
                </h3>
                <button className="btn btn-secondary btn-sm" onClick={() => { setShowCompose(false); setReplyTo(null) }}>Отмена</button>
              </div>

              <form onSubmit={handleSend}>
                <div style={{ display: 'grid', gap: 14 }}>

                  {/* Тип получателя */}
                  {!replyTo && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Кому *</label>
                      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                        {[
                          { value: 'personal', label: 'Сотруднику' },
                          { value: 'department', label: 'Отделу' },
                          { value: 'admin', label: 'Администратору' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`btn btn-sm ${form.recipient_type === opt.value ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setForm({ ...form, recipient_type: opt.value, recipient_employee_id: '', recipient_department_id: '' })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Выбор сотрудника */}
                  {form.recipient_type === 'personal' && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Сотрудник *</label>
                      <EmployeeSearchSelect
                        employees={employees}
                        departments={departments}
                        value={form.recipient_employee_id}
                        onChange={(v) => setForm({ ...form, recipient_employee_id: v })}
                        placeholder="— Выбрать сотрудника —"
                        required
                        allowEmpty={false}
                      />
                    </div>
                  )}

                  {/* Выбор отдела */}
                  {form.recipient_type === 'department' && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Отдел *</label>
                      <select
                        value={form.recipient_department_id}
                        onChange={(e) => setForm({ ...form, recipient_department_id: e.target.value })}
                        required
                      >
                        <option value="">— Выбрать отдел —</option>
                        {departments.map((d) => (
                          <option key={d.department_id} value={d.department_id}>
                            [{d.code}] {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {form.recipient_type === 'admin' && (
                    <div style={{ padding: '8px 12px', background: '#eff6ff', borderRadius: 6, fontSize: 13, color: '#1d4ed8' }}>
                      Сообщение будет доставлено всем администраторам системы
                    </div>
                  )}

                  {/* Тема */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Тема</label>
                    <input
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="Укажите тему..."
                    />
                  </div>

                  {/* Текст */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Текст сообщения *</label>
                    <textarea
                      value={form.body}
                      onChange={(e) => setForm({ ...form, body: e.target.value })}
                      required
                      rows={6}
                      placeholder="Введите текст сообщения..."
                      style={{ resize: 'vertical' }}
                    />
                  </div>

                  {error && <div className="error-msg">{error}</div>}

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn btn-primary" disabled={sending}>
                      {sending ? 'Отправка...' : 'Отправить'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => { setShowCompose(false); setReplyTo(null) }}>
                      Отмена
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Просмотр сообщения */}
        {selected && !showCompose && (
          <div style={{ padding: 24 }}>
            <div className="card">
              {/* Шапка */}
              <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 16, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>
                    {selected.subject || '(без темы)'}
                  </h2>
                  <div style={{ display: 'flex', gap: 8, marginLeft: 16 }}>
                    <button className="btn btn-secondary btn-sm" onClick={startReply}>
                      Ответить
                    </button>
                    {tab === 'inbox' && (
                      <button
                        className="btn btn-sm"
                        style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, padding: '6px 12px', cursor: 'pointer' }}
                        onClick={() => handleDelete(selected.message_id)}
                      >
                        Удалить
                      </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>✕</button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 16px', marginTop: 14, fontSize: 13 }}>
                  <span style={{ color: 'var(--text-muted)' }}>От:</span>
                  <span style={{ fontWeight: 600 }}>
                    {selected.sender?.full_name}
                    {selected.sender?.position && <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> — {selected.sender.position}</span>}
                  </span>

                  <span style={{ color: 'var(--text-muted)' }}>Кому:</span>
                  <span>
                    <span style={{ fontSize: 11, background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 500, marginRight: 6 }}>
                      {TYPE_LABEL[selected.recipient_type]}
                    </span>
                    <RecipientLabel msg={selected} />
                  </span>

                  <span style={{ color: 'var(--text-muted)' }}>Дата:</span>
                  <span>{new Date(selected.created_at).toLocaleString('ru-RU')}</span>
                </div>
              </div>

              {/* Тело */}
              <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap', color: '#1e293b' }}>
                {selected.body}
              </div>
            </div>
          </div>
        )}

        {/* Пустое состояние */}
        {!selected && !showCompose && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>✉</div>
            <div style={{ fontSize: 15 }}>Выберите сообщение или напишите новое</div>
          </div>
        )}
      </div>
    </div>
  )
}
