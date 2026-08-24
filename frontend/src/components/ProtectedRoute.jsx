import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Layout from './Layout'

export default function ProtectedRoute({ children, roles }) {
  const { user } = useSelector((s) => s.auth)

  if (!localStorage.getItem('access_token')) return <Navigate to="/login" replace />
  if (!user) return <div style={{ padding: 40 }}>Загрузка...</div>
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />

  return <Layout>{children}</Layout>
}
