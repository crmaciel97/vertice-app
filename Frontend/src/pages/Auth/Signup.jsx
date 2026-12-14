import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import useTituloPagina from '../../hooks/useTituloPagina.js'
import AuthLayout from './AuthLayout.jsx'
import Input from '../../components/Input.jsx'
import GoogleButton from './GoogleButton.jsx'

export default function Signup() {
  useTituloPagina('Criar conta')
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    setCarregando(true)
    // Cadastro via Supabase Auth — o próprio Supabase cuida de hashing de senha e
    // envia o e-mail de verificação obrigatório (seção 5 do documento mestre).
    const { error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: { nome_completo: nome },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    setCarregando(false)

    if (error) {
      setErro(error.message === 'User already registered' ? 'Este e-mail já está cadastrado.' : error.message)
      return
    }

    navigate('/confirme-seu-email')
  }

  return (
    <AuthLayout
      eyebrow="COMECE GRÁTIS"
      titulo="Crie sua conta"
      subtitulo="7 dias do plano Performance completo, sem cartão de crédito."
      rodape={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="text-electric-cyan hover:underline">
            Entrar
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
        <Input label="Nome completo" type="text" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <Input label="E-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          label="Senha"
          type="password"
          required
          minLength={6}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button type="submit" disabled={carregando} className="btn-primary w-full disabled:opacity-60">
          {carregando ? 'Criando conta...' : 'Criar conta grátis'}
        </button>
        <p className="text-center text-xs text-muted">
          Ao criar a conta, você concorda com os{' '}
          <Link to="/termos" className="underline hover:text-offwhite">Termos de uso</Link> e a{' '}
          <Link to="/privacidade" className="underline hover:text-offwhite">Política de privacidade</Link>.
        </p>
      </form>
    </AuthLayout>
  )
}
