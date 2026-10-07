import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import AuthLayout from './AuthLayout.jsx'
import Input from '../../components/Input.jsx'

// Página que o link de e-mail do Supabase abre. O Supabase já autentica a sessão
// temporária pelo token do link antes de chegar aqui; só pedimos a nova senha.
export default function RedefinirSenha() {
  const navigate = useNavigate()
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
    const { error } = await supabase.auth.updateUser({ password: senha })
    setCarregando(false)

    if (error) {
      setErro(error.message)
      return
    }

    navigate('/hoje')
  }

  return (
    <AuthLayout eyebrow="NOVA SENHA" titulo="Defina sua nova senha">
      <form onSubmit={aoEnviar} className="space-y-4">
        <Input
          label="Nova senha"
          type="password"
          required
          minLength={6}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button type="submit" disabled={carregando} className="btn-primary w-full disabled:opacity-60">
          {carregando ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>
    </AuthLayout>
  )
}
