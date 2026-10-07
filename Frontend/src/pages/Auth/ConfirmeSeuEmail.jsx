import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import { useAuth } from '../../context/AuthContext.jsx'
import AuthLayout from './AuthLayout.jsx'

// Bloqueio de acesso até a confirmação do e-mail (seção 5): usuário não confirmado
// vê só esta tela em vez de qualquer página do app autenticado.
export default function ConfirmeSeuEmail() {
  const { usuario, logout } = useAuth()
  const [reenviado, setReenviado] = useState(false)

  async function reenviarEmail() {
    if (!usuario?.email) return
    await supabase.auth.resend({ type: 'signup', email: usuario.email })
    setReenviado(true)
  }

  return (
    <AuthLayout eyebrow="ÚLTIMO PASSO" titulo="Confirme seu e-mail">
      <p className="text-sm text-muted">
        Enviamos um link de confirmação para{' '}
        <span className="text-offwhite">{usuario?.email ?? 'seu e-mail'}</span>. Clique nele para liberar seu acesso
        ao Vértice.
      </p>

      <button onClick={reenviarEmail} className="btn-secondary mt-6 w-full" disabled={reenviado}>
        {reenviado ? 'E-mail reenviado ✓' : 'Reenviar e-mail de confirmação'}
      </button>

      <button onClick={logout} className="mt-4 w-full text-center text-sm text-muted hover:text-offwhite">
        Sair e usar outra conta
      </button>

      <Link to="/" className="mt-2 block text-center text-xs text-muted hover:text-offwhite">
        Voltar para a Home
      </Link>
    </AuthLayout>
  )
}
