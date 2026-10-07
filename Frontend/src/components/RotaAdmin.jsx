import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Simbolo } from './Logo.jsx'

// Guarda de rota exclusiva do /admin — exige sessão válida E profile.role === 'admin'.
// A checagem de verdade acontece no Backend (middleware verificarAdmin, service_role);
// isso aqui só evita que um usuário comum veja a tela antes da API recusar.
export default function RotaAdmin() {
  const { sessao, profile, carregando } = useAuth()

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Simbolo size={40} className="animate-pulse" />
      </div>
    )
  }

  if (!sessao) return <Navigate to="/login" replace />
  if (profile && profile.role !== 'admin') return <Navigate to="/hoje" replace />

  return <Outlet />
}
