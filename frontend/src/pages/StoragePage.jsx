import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../api/axios'
import EmployeeSearchSelect from '../components/EmployeeSearchSelect'

export default function StoragePage() {
  const { user } = useSelector((s) => s.auth)
  const [storage, setStorage] = useState([])
  const [myStorage, setMyStorage] = useState([])
  const [materials, setMaterials] = useState([])
  const [departments, setDepartments] = useState([])
  const [employees, setEmployees] = useState([])
  const [filterDept, setFilterDept] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const [showIssue, setShowIssue] = useState(false)
  const [showMatForm, setShowMatForm] = useState(false)
  const [addForm, setAddForm] = useState({ material_id: '', quantity: '', min_quantity: '' })
  const [issueForm, setIssueForm] = useState({ employee_id: '', material_id: '', quantity: '' })
  const [matForm, setMatForm] = useState({ name: '', model: '', unit: '', price: '' })
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('storage')

  const isManager = ['admin', 'manager'].includes(user?.role)

  useEffect(() => {
    api.get('/materials').then((r) => setMaterials(r.data))
    if (isManager) {
      api.get('/storage').then((r) => setStorage(r.data))
      api.get('/employees').then((r) => setEmployees(r.data))
      api.get('/departments').then((r) => setDepartments(r.data))
    } else {
      api.get('/storage/my').then((r) => setMyStorage(r.data))
    }
  }, [isManager])

  const handleAdd = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const { data } = await api.post('/storage', {
        material_id: parseInt(addForm.material_id),
        quantity: parseFloat(addForm.quantity),
        min_quantity: parseFloat(addForm.min_quantity || 0),
      })
      setStorage(storage.some((s) => s.storage_id === data.storage_id)
        ? storage.map((s) => s.storage_id === data.storage_id ? data : s)
        : [...storage, data]
      )
      setShowAdd(false)
      setAddForm({ material_id: '', quantity: '', min_quantity: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleIssue = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await api.post('/storage/issue', {
        employee_id: parseInt(issueForm.employee_id),
        material_id: parseInt(issueForm.material_id),
        quantity: parseFloat(issueForm.quantity),
      })
      const { data } = await api.get('/storage')
      setStorage(data)
      setShowIssue(false)
      setIssueForm({ employee_id: '', material_id: '', quantity: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка выдачи')
    }
  }

  const handleCreateMaterial = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const payload = {
        name: matForm.name,
        model: matForm.model || null,
        unit: matForm.unit || 'шт',
        price: parseFloat(matForm.price) || 0,
      }
      const { data } = await api.post('/materials', payload)
      setMaterials([...materials, data])
      setShowMatForm(false)
      setMatForm({ name: '', model: '', unit: '', price: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка создания материала')
    }
  }

  // Фильтр склада по отделу (личный склад — смотрим у кого dept совпадает)
  const filteredStorage = filterDept === 'all' ? storage : storage.filter(() => true) // склад не делится, фильтр только для выдачи

  return (
    <div>
      <div className="page-header">
        <h1>{isManager ? 'Склад' : 'Мой склад'}</h1>
        {isManager && (
          <div style={{ display: 'flex', gap: 8 }}>
            {activeTab === 'storage' && <>
              <button className="btn btn-secondary btn-sm" onClick={() => { setShowIssue(!showIssue); setShowAdd(false) }}>
                Выдать материал
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => { setShowAdd(!showAdd); setShowIssue(false) }}>
                + Поступление
              </button>
            </>}
            {activeTab === 'materials' && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowMatForm(!showMatForm)}>
                {showMatForm ? 'Отмена' : '+ Новый материал'}
              </button>
            )}
          </div>
        )}
      </div>

      {isManager && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
          {[
            { key: 'storage', label: 'Остатки на складе' },
            { key: 'materials', label: 'Справочник материалов' },
          ].map((t) => (
            <button key={t.key}
              className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setActiveTab(t.key); setShowAdd(false); setShowIssue(false); setShowMatForm(false) }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'materials' && isManager && (
        <div>
          {showMatForm && (
            <div className="card" style={{ marginBottom: 16 }}>
              <h3 style={{ marginBottom: 12 }}>Создать материал</h3>
              <form onSubmit={handleCreateMaterial} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Наименование *</label>
                  <input value={matForm.name} onChange={(e) => setMatForm({ ...matForm, name: e.target.value })} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Модель</label>
                  <input value={matForm.model} onChange={(e) => setMatForm({ ...matForm, model: e.target.value })} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Ед. изм.</label>
                  <input value={matForm.unit} onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })} placeholder="шт" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Цена (₸)</label>
                  <input type="number" min="0" step="0.01" value={matForm.price} onChange={(e) => setMatForm({ ...matForm, price: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Создать</button>
              </form>
              {error && <div className="error-msg" style={{ marginTop: 8 }}>{error}</div>}
            </div>
          )}
          <div className="card">
            <table>
              <thead>
                <tr><th>Наименование</th><th>Модель</th><th>Ед. изм.</th><th>Цена (₸)</th></tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr key={m.material_id}>
                    <td style={{ fontWeight: 500 }}>{m.name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{m.model || '—'}</td>
                    <td>{m.unit || '—'}</td>
                    <td style={{ fontWeight: 600 }}>
                      {m.price ? Number(m.price).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₸' : '—'}
                    </td>
                  </tr>
                ))}
                {materials.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>Нет материалов</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'storage' && showAdd && isManager && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginBottom: 12 }}>Добавить поступление материала</h3>
          <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Материал *</label>
              <select value={addForm.material_id} onChange={(e) => setAddForm({ ...addForm, material_id: e.target.value })} required>
                <option value="">— Выбрать —</option>
                {materials.map((m) => <option key={m.material_id} value={m.material_id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Количество *</label>
              <input type="number" min="0.01" step="0.01" value={addForm.quantity} onChange={(e) => setAddForm({ ...addForm, quantity: e.target.value })} required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Мин. остаток</label>
              <input type="number" min="0" step="0.01" value={addForm.min_quantity} onChange={(e) => setAddForm({ ...addForm, min_quantity: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Добавить</button>
          </form>
          {error && <div className="error-msg" style={{ marginTop: 8 }}>{error}</div>}
        </div>
      )}

      {activeTab === 'storage' && showIssue && isManager && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginBottom: 12 }}>Выдача материала сотруднику</h3>
          <form onSubmit={handleIssue} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Сотрудник *</label>
              <EmployeeSearchSelect
                employees={employees}
                departments={departments}
                value={issueForm.employee_id}
                onChange={(v) => setIssueForm({ ...issueForm, employee_id: v })}
                placeholder="— Выбрать сотрудника —"
                required
                allowEmpty={false}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Материал *</label>
              <select value={issueForm.material_id} onChange={(e) => setIssueForm({ ...issueForm, material_id: e.target.value })} required>
                <option value="">— Выбрать —</option>
                {materials.map((m) => <option key={m.material_id} value={m.material_id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Количество *</label>
              <input type="number" min="0.01" step="0.01" value={issueForm.quantity} onChange={(e) => setIssueForm({ ...issueForm, quantity: e.target.value })} required />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Выдать</button>
          </form>
          {error && <div className="error-msg" style={{ marginTop: 8 }}>{error}</div>}
        </div>
      )}

      {activeTab === 'storage' && <div className="card">
        <table>
          <thead>
            <tr>
              <th>Материал</th><th>Модель</th><th>Ед. изм.</th>
              <th>Остаток</th>{isManager && <th>Мин. остаток</th>}<th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {(isManager ? filteredStorage : myStorage).map((item) => {
              const isLow = isManager && item.quantity <= item.min_quantity
              return (
                <tr key={item.storage_id || item.id}>
                  <td style={{ fontWeight: 500 }}>{item.material?.name || `#${item.material_id}`}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{item.material?.model || '—'}</td>
                  <td>{item.material?.unit || '—'}</td>
                  <td style={{ fontWeight: 600, color: isLow ? 'var(--danger)' : 'inherit' }}>{item.quantity}</td>
                  {isManager && <td>{item.min_quantity}</td>}
                  <td>
                    {isManager && (isLow
                      ? <span className="badge badge-high">Мало</span>
                      : <span className="badge badge-done">В норме</span>)}
                  </td>
                </tr>
              )
            })}
            {(isManager ? filteredStorage : myStorage).length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>Нет данных</td></tr>
            )}
          </tbody>
        </table>
      </div>}
    </div>
  )
}
