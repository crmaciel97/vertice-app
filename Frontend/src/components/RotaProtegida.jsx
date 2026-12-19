import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Simbolo } from './Logo.jsx'

// Guarda de rota: exige sessão válida, e-mail confirmado, trial/assinatura ativos
// e onboarding concluído antes de liberar o app autenticado (seção 5 e 6 do documento mestre).
export default function RotaProtegida() {
  const { sessao, usuario, profile, carregando } = useAuth()
  const location = useLocation()

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Simbolo size={40} className="animate-pulse" />
      </div>
    )
  }

  if (!sessao) {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />
  }

  if (!usuario?.email_confirmed_at) {
    return <Navigate to="/confirme-seu-email" replace />
  }

  // Usuário criado pelo admin com senha temporária: deve trocar antes de continuar.
  if (profile?.deve_trocar_senha && location.pathname !== '/trocar-senha') {
    return <Navigate to="/trocar-senha" replace />
  }

  if (profile && !profile.onboarding_concluido && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  const trialExpirado =
    profile?.plano === 'trial' && profile?.trial_expira_em && new Date(profile.trial_expira_em) < new Date()

  if (trialExpirado && location.pathname !== '/trial-expired') {
    return <Navigate to="/trial-expired" replace />
  }

  return <Outlet />
}
