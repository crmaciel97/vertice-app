import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import AuthLayout from './AuthLayout.jsx'
import Input from '../../components/Input.jsx'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    // Fluxo nativo do Supabase: gera um link de recuperação com expiração automática,
    // sem precisar implementar geração/validação de token manualmente.
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })

    setCarregando(false)
    if (error) {
      setErro(error.message)
      return
    }
    setEnviado(true)
  }

  if (enviado) {
    return (
      <AuthLayout eyebrow="VERIFIQUE SEU E-MAIL" titulo="Link enviado">
        <p className="text-sm text-muted">
          Se <span className="text-offwhite">{email}</span> estiver cadastrado, você vai receber um link para
          redefinir sua senha em instantes.
        </p>
        <Link to="/login" className="btn-secondary mt-6 block text-center">
          Voltar para o login
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      eyebrow="RECUPERAR ACESSO"
      titulo="Esqueceu a senha?"
      subtitulo="Enviamos um link de redefinição para o seu e-mail cadastrado."
      rodape={
        <Link to="/login" className="text-electric-cyan hover:underline">
          Voltar para o login
        </Link>
      }
    >
      <form onSubmit={aoEnviar} className="space-y-4">
        <Input label="E-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button type="submit" disabled={carregando} className="btn-primary w-full disabled:opacity-60">
          {carregando ? 'Enviando...' : 'Enviar link de recuperação'}
        </button>
      </form>
    </AuthLayout>
  )
}
