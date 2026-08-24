import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { login } from '../store/slices/authSlice'
import api from '../api/axios'

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error, user } = useSelector((s) => s.auth)
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({ login: '', password: '', confirm: '' })
  const [regError, setRegError] = useState('')
  const [regSuccess, setRegSuccess] = useState(false)

  useEffect(() => {
    if (user) navigate('/')
  }, [user, navigate])

  const handleLogin = (e) => {
    e.preventDefault()
    dispatch(login({ login: form.login, password: form.password }))
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setRegError('')
    if (form.password !== form.confirm) {
      setRegError('Пароли не совпадают')
      return
    }
    try {
      await api.post('/auth/register', { login: form.login, password: form.password })
      setRegSuccess(true)
      setForm({ login: '', password: '', confirm: '' })
    } catch (err) {
      setRegError(err.response?.data?.detail || 'Ошибка регистрации')
    }
  }

  const switchMode = (m) => {
    setMode(m)
    setRegError('')
    setRegSuccess(false)
    setForm({ login: '', password: '', confirm: '' })
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--primary)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: '40px 36px', width: 400, boxShadow: '0 8px 32px rgba(0,0,0,.2)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🏢</div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>АО «Казахтелеком»</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Система для учёта ресурсов</p>
        </div>

        {/* Переключатель */}
        <div style={{ display: 'flex', background: '#f0f2f5', borderRadius: 8, padding: 4, marginBottom: 24 }}>
          {['login', 'register'].map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              style={{
                flex: 1, padding: '8px', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer',
                background: mode === m ? '#fff' : 'transparent',
                color: mode === m ? 'var(--primary)' : 'var(--text-muted)',
                boxShadow: mode === m ? '0 1px 4px rgba(0,0,0,.1)' : 'none',
                transition: 'all .2s',
              }}
            >
              {m === 'login' ? 'Войти' : 'Регистрация'}
            </button>
          ))}
        </div>

        {/* Форма входа */}
        {mode === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Логин</label>
              <input type="text" placeholder="Введите логин" value={form.login}
                onChange={(e) => setForm({ ...form, login: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <input type="password" placeholder="Введите пароль" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
            {error && <div className="error-msg" style={{ marginBottom: 12 }}>⚠ {error}</div>}
            <button type="submit" className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '10px' }} disabled={loading}>
              {loading ? 'Вход...' : 'Войти'}
            </button>
          </form>
        )}

        {/* Форма регистрации */}
        {mode === 'register' && (
          <>
            {regSuccess ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
                <p style={{ fontWeight: 600, color: 'var(--primary)', marginBottom: 8 }}>Регистрация прошла успешно!</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
                  Теперь вы можете войти в систему.
                </p>
                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => switchMode('login')}>
                  Войти
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister}>
                <div className="form-group">
                  <label>Логин</label>
                  <input type="text" placeholder="Придумайте логин" value={form.login}
                    onChange={(e) => setForm({ ...form, login: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Пароль</label>
                  <input type="password" placeholder="Минимум 6 символов" value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Повторите пароль</label>
                  <input type="password" placeholder="Повторите пароль" value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
                </div>
                {regError && <div className="error-msg" style={{ marginBottom: 12 }}>⚠ {regError}</div>}
                <button type="submit" className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '10px' }}>
                  Зарегистрироваться
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  )
}
