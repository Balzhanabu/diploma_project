import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api/axios'

const STATUS_OPTIONS = [
  { value: 'new', label: 'Новая' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'review', label: 'На проверке' },
  { value: 'completed', label: 'Завершена' },
]

function FileIcon({ mime }) {
  if (!mime) return '📎'
  if (mime.startsWith('image/')) return '🖼'
  if (mime === 'application/pdf') return '📄'
  if (mime.includes('word')) return '📝'
  if (mime.includes('excel') || mime.includes('spreadsheet')) return '📊'
  return '📎'
}

export default function TaskDetailPage() {
  const { id } = useParams()
  const { user } = useSelector((s) => s.auth)
  const [task, setTask] = useState(null)
  const [comments, setComments] = useState([])
  const [attachments, setAttachments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [evalScore, setEvalScore] = useState(5)
  const [evalComment, setEvalComment] = useState('')
  const [evalDone, setEvalDone] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [recommendations, setRecommendations] = useState(null)
  const [loadingRec, setLoadingRec] = useState(false)
  const fileRef = useRef()

  useEffect(() => {
    api.get(`/tasks/${id}`).then((r) => {
      setTask(r.data)
      setProgress(r.data.progress_percent)
      setStatus(r.data.status)
      if (r.data.evaluation) setEvalDone(true)
    })
    api.get(`/tasks/${id}/comments`).then((r) => setComments(r.data))
    api.get(`/attachments/task/${id}`).then((r) => setAttachments(r.data))
  }, [id])

  const handleUpdate = async () => {
    setError('')
    try {
      const { data } = await api.patch(`/tasks/${id}`, { progress_percent: progress, status })
      setTask(data)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка сохранения')
    }
  }

  const handleComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return
    const { data } = await api.post(`/tasks/${id}/comments`, { text: commentText })
    setComments([...comments, data])
    setCommentText('')
  }

  const handleEvaluate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.post(`/tasks/${id}/evaluate`, { score: evalScore, comment: evalComment })
      setEvalDone(true)
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка оценки')
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('task_id', id)
    try {
      const { data } = await api.post('/attachments', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setAttachments([...attachments, data])
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка загрузки файла')
    } finally {
      setUploading(false)
      fileRef.current.value = ''
    }
  }

  const handleDeleteAttachment = async (attId) => {
    await api.delete(`/attachments/${attId}`)
    setAttachments(attachments.filter((a) => a.attachment_id !== attId))
  }

  const downloadAttachment = async (attId, filename) => {
    const response = await api.get(`/attachments/${attId}/download`, { responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadAct = async () => {
    const response = await api.get(`/acts/task/${id}`, { responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `act_task_${id}.xlsx`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleLoadRecommendations = async () => {
    setLoadingRec(true)
    try {
      const { data } = await api.get(`/analytics/recommend-employee/${id}`)
      setRecommendations(data)
    } finally {
      setLoadingRec(false)
    }
  }

  const handleAssignEmployee = async (empId) => {
    const { data } = await api.patch(`/tasks/${id}`, { employee_id: empId })
    setTask(data)
    setRecommendations(null)
  }

  const fmtSize = (b) => b > 1048576 ? `${(b / 1048576).toFixed(1)} МБ` : `${(b / 1024).toFixed(0)} КБ`

  if (!task) return <div style={{ padding: 40 }}>Загрузка...</div>

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to={`/projects/${task.project_id}`} style={{ color: 'var(--primary)', fontSize: 13 }}>← К проекту</Link>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)', marginBottom: 8 }}>{task.name}</h1>
            {task.description && <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 12 }}>{task.description}</p>}
            <div style={{ display: 'flex', gap: 20, fontSize: 13, color: 'var(--text-muted)' }}>
              {task.date_start && <span>Начало: {task.date_start}</span>}
              {task.date_end && <span>Дедлайн: {task.date_end}</span>}
            </div>
          </div>
          {['admin', 'manager'].includes(user?.role) && task.status === 'completed' && (
            <button className="btn btn-secondary btn-sm" onClick={handleDownloadAct}>
              Скачать акт (PDF)
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 14, fontSize: 15 }}>Прогресс и статус</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Статус</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Прогресс: {progress}%</label>
            <input type="range" min={0} max={100} value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              style={{ width: '100%', marginTop: 8 }}
            />
          </div>
        </div>
        {error && <div className="error-msg" style={{ marginBottom: 8 }}>{error}</div>}
        <button className="btn btn-primary btn-sm" onClick={handleUpdate}>
          {saved ? 'Сохранено!' : 'Сохранить'}
        </button>
      </div>

      {task.materials?.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12, fontSize: 15 }}>Использованные материалы</h3>
          <table>
            <thead><tr><th>Материал</th><th>Количество</th></tr></thead>
            <tbody>
              {task.materials.map((m) => (
                <tr key={m.material_id}>
                  <td>Материал #{m.material_id}</td>
                  <td>{m.quantity_used}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Вложения */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ fontSize: 15 }}>Вложения ({attachments.length})</h3>
          <label style={{
            cursor: 'pointer', background: 'var(--primary)', color: '#fff',
            padding: '6px 14px', borderRadius: 6, fontSize: 13, fontWeight: 500,
          }}>
            {uploading ? 'Загрузка...' : '+ Прикрепить файл'}
            <input ref={fileRef} type="file" hidden onChange={handleUpload} disabled={uploading}
              accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx,.txt" />
          </label>
        </div>
        {attachments.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Файлов нет</div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {attachments.map((a) => (
            <div key={a.attachment_id} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 12px', background: '#f8fafc', borderRadius: 8,
              border: '1px solid var(--border)', fontSize: 13,
            }}>
              <span style={{ fontSize: 18 }}><FileIcon mime={a.mime_type} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <button
                  onClick={() => downloadAttachment(a.attachment_id, a.filename)}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--primary)', fontWeight: 500, display: 'block', lineHeight: 1.3, fontSize: 13, textAlign: 'left' }}
                >
                  {a.filename}
                </button>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{fmtSize(a.file_size)}</span>
              </div>
              <button onClick={() => handleDeleteAttachment(a.attachment_id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 16, padding: '0 4px' }}>
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {['admin', 'manager'].includes(user?.role) && task.status !== 'completed' && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: recommendations ? 14 : 0 }}>
            <h3 style={{ fontSize: 15 }}>🤖 Рекомендации ИИ по исполнителю</h3>
            <button className="btn btn-secondary btn-sm" onClick={handleLoadRecommendations} disabled={loadingRec}>
              {loadingRec ? 'Загрузка...' : recommendations ? 'Обновить' : 'Подобрать исполнителя'}
            </button>
          </div>
          {recommendations && (
            <div>
              {task.assignee && (
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
                  Текущий исполнитель: <strong>{task.assignee.full_name}</strong>
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recommendations.slice(0, 5).map((r, i) => (
                  <div key={r.employee_id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)',
                    background: i === 0 ? '#f0fdf4' : '#fff',
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: 13, fontWeight: 700,
                      background: i === 0 ? '#16a34a' : '#e5e7eb', color: i === 0 ? '#fff' : '#374151',
                    }}>{i + 1}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{r.full_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {r.position || '—'} · {r.department || 'Без отдела'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: 12 }}>
                      <div style={{ color: '#f59e0b', letterSpacing: 1 }}>
                        {'★'.repeat(Math.round(r.rating / 2))}{'☆'.repeat(5 - Math.round(r.rating / 2))}
                        <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>{r.rating.toFixed(1)}</span>
                      </div>
                      <div style={{ color: r.active_tasks >= 3 ? '#dc2626' : 'var(--text-muted)' }}>
                        {r.active_tasks} активных задач
                      </div>
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleAssignEmployee(r.employee_id)}
                      disabled={task.assignee?.employee_id === r.employee_id}
                    >
                      {task.assignee?.employee_id === r.employee_id ? 'Назначен' : 'Назначить'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {user?.role === 'manager' && task.status === 'completed' && !evalDone && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 14, fontSize: 15 }}>Оценить задачу</h3>
          <form onSubmit={handleEvaluate}>
            <div className="form-group">
              <label>Оценка (1–10): {evalScore}</label>
              <input type="range" min={1} max={10} value={evalScore}
                onChange={(e) => setEvalScore(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
            <div className="form-group">
              <label>Комментарий</label>
              <textarea value={evalComment} onChange={(e) => setEvalComment(e.target.value)} />
            </div>
            {error && <div className="error-msg">{error}</div>}
            <button type="submit" className="btn btn-primary btn-sm">Сохранить оценку</button>
          </form>
        </div>
      )}
      {evalDone && (
        <div style={{ padding: '10px 16px', background: '#e8f5e9', borderRadius: 8, marginBottom: 20, fontSize: 13 }}>
          Задача оценена
        </div>
      )}

      <div className="card">
        <h3 style={{ marginBottom: 14, fontSize: 15 }}>Комментарии ({comments.length})</h3>
        <form onSubmit={handleComment} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input value={commentText} onChange={(e) => setCommentText(e.target.value)}
            placeholder="Добавить комментарий..." style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6 }} />
          <button type="submit" className="btn btn-primary btn-sm">Отправить</button>
        </form>
        {comments.map((c) => (
          <div key={c.comment_id} style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 6, marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              Сотрудник #{c.employee_id} · {new Date(c.created_at).toLocaleString('ru')}
            </div>
            <div style={{ fontSize: 14 }}>{c.text}</div>
          </div>
        ))}
        {comments.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Комментариев пока нет</div>}
      </div>
    </div>
  )
}
