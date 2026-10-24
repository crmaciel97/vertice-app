import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import { mensagemErroSupabase } from '../../services/erroSupabase.js'
import AuthLayout from './AuthLayout.jsx'
import Input from '../../components/Input.jsx'

// Login dedicado de administrador (/admin/login).
//
// Diferente do /login comum (que manda todo mundo para /hoje), aqui a entrada só é
// concluída se o profile.role === 'admin'. Quem não for admin é deslogado na hora e vê
// "acesso negado" — a tela não serve como porta dos fundos para usuário comum.
//
// Segurança real continua no Backend (middleware verificarAdmin, com service_role).
// Esta checagem no Frontend é só de experiência: evita jogar um não-admin para dentro
// do /admin e deixar a API recusar depois.
export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha })

    if (error) {
      setCarregando(false)
      setErro(mensagemErroSupabase(error))
      return
    }

    // Autenticou — agora confirma o papel de admin na tabela profiles.
    const { data: perfil, error: erroPerfil } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single()

    setCarregando(false)

    if (erroPerfil) {
      setErro(mensagemErroSupabase(erroPerfil))
      return
    }

    if (perfil?.role !== 'admin') {
      // Não é admin: encerra a sessão imediatamente e recusa.
      await supabase.auth.signOut()
      setErro('Acesso negado. Esta área é exclusiva para administradores.')
      return
    }

    navigate('/admin')
  }

  return (
    <AuthLayout
      eyebrow="ÁREA RESTRITA"
      titulo="Acesso Administrativo"
      subtitulo="Entre com uma conta de administrador para gerenciar o sistema."
      rodape={
        <Link to="/login" className="text-electric-cyan hover:underline">
          ← Voltar para o login normal
        </Link>
      }
    >
      <form onSubmit={aoEnviar} className="space-y-4">
        <Input
          label="E-mail"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        <Input
          label="Senha"
          type="password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="current-password"
        />
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button type="submit" disabled={carregando} className="btn-primary w-full disabled:opacity-60">
          {carregando ? 'Verificando...' : 'Entrar como admin'}
        </button>
      </form>
    </AuthLayout>
  )
}
