import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import { useAuth } from '../../context/AuthContext.jsx'
import AuthLayout from './AuthLayout.jsx'
import Input from '../../components/Input.jsx'
import useTituloPagina from '../../hooks/useTituloPagina.js'

// Exibida quando profile.deve_trocar_senha === true.
// O usuário NÃO pode navegar para outra tela enquanto não trocar — o AuthContext e o
// App.jsx verificam esse flag antes de qualquer rota autenticada.
export default function TrocarSenha() {
  useTituloPagina('Criar sua senha')
  const navigate = useNavigate()
  const { recarregarProfile } = useAuth()
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function aoEnviar(e) {
    e.preventDefault()
    setErro('')

    if (senha.length < 8) {
      setErro('A senha precisa ter pelo menos 8 caracteres.')
      return
    }
    if (senha !== confirmar) {
      setErro('As senhas não coincidem.')
      return
    }

    setCarregando(true)
    try {
      // 1. Atualiza a senha no Supabase Auth
      const { error: authError } = await supabase.auth.updateUser({ password: senha })
      if (authError) throw new Error(authError.message)

      // 2. Remove o flag deve_trocar_senha via backend (reutiliza a rota de edição)
      const sessao = (await supabase.auth.getSession()).data.session
      await fetch(`${import.meta.env.VITE_API_URL}/admin/usuarios/${sessao.user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessao.access_token}`,
        },
        body: JSON.stringify({ deveTrocarSenha: false }),
      })

      await recarregarProfile()
      navigate('/hoje', { replace: true })
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="PRIMEIRO ACESSO"
      titulo="Crie sua senha"
      subtitulo="Sua conta foi criada pelo administrador. Escolha uma senha para continuar."
    >
      <form onSubmit={aoEnviar} className="space-y-4">
        <Input
          label="Nova senha"
          type="password"
          required
          minLength={8}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        <Input
          label="Confirmar senha"
          type="password"
          required
          minLength={8}
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
        />
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button type="submit" disabled={carregando} className="btn-primary w-full disabled:opacity-60">
          {carregando ? 'Salvando...' : 'Salvar e entrar'}
        </button>
      </form>
    </AuthLayout>
  )
}
