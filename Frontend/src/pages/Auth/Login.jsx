import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import useTituloPagina from '../../hooks/useTituloPagina.js'
import AuthLayout from './AuthLayout.jsx'
import Input from '../../components/Input.jsx'
import GoogleButton from './GoogleButton.jsx'
import { mensagemErroSupabase } from '../../services/erroSupabase.js'

export default function Login() {
  useTituloPagina('Entrar')
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    setCarregando(false)

    if (error) {
      setErro(mensagemErroSupabase(error))
      return
    }

    navigate(location.state?.de ?? '/hoje')
  }

  return (
    <AuthLayout
      eyebrow="BEM-VINDO DE VOLTA"
      titulo="Entrar"
      rodape={
        <>
          Novo por aqui?{' '}
          <Link to="/signup" className="text-electric-cyan hover:underline">
            Crie sua conta grátis
          </Link>
        </>
      }
    >
      <GoogleButton />

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate" />
        <span className="font-mono text-xs text-muted">OU</span>
        <div className="h-px flex-1 bg-slate" />
      </div>

      <form onSubmit={aoEnviar} className="space-y-4">
        <Input label="E-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div>
          <Input label="Senha" type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
          <Link to="/forgot-password" className="mt-1.5 block text-right text-xs text-electric-cyan hover:underline">
            Esqueceu a senha?
          </Link>
        </div>
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button type="submit" disabled={carregando} className="btn-primary w-full disabled:opacity-60">
          {carregando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </AuthLayout>
  )
}
