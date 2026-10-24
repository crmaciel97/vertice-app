import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Simbolo } from './Logo.jsx'

// Guarda de rota exclusiva do /admin — exige sessão válida E profile.role === 'admin'.
// A checagem de verdade acontece no Backend (middleware verificarAdmin, service_role);
// isso aqui só evita que um usuário comum veja a tela antes da API recusar.
//
// profile vem do AuthContext, carregado uma vez no login e mantido em memória — se o
// role mudar no banco DEPOIS do login (ex: promovido a admin via SQL direto), a sessão
// já aberta nunca saberia disso até um logout/login manual. Por isso recarrega o
// profile toda vez que esta rota é acessada, em vez de confiar só no cache do contexto.
export default function RotaAdmin() {
  const { sessao, profile, carregando, recarregarProfile } = useAuth()
  const [revalidando, setRevalidando] = useState(true)

  useEffect(() => {
    if (sessao) {
      Promise.resolve(recarregarProfile()).finally(() => setRevalidando(false))
    } else {
      setRevalidando(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessao])

  if (carregando || revalidando) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Simbolo size={40} className="animate-pulse" />
      </div>
    )
  }

  if (!sessao) return <Navigate to="/admin/login" replace />
  if (profile && profile.role !== 'admin') return <Navigate to="/hoje" replace />

  return <Outlet />
}
