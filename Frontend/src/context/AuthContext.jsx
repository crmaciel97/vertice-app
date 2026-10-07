import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../services/supabaseClient.js'

const AuthContext = createContext(null)

// Contexto global de autenticação: mantém a sessão do Supabase e o profile (tabela
// profiles) sincronizados em toda a árvore de componentes, para não precisar buscar
// o usuário de novo em cada tela.
export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null)
  const [profile, setProfile] = useState(null)
  const [carregando, setCarregando] = useState(true)

  async function buscarProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data ?? null)
  }

  useEffect(() => {
    // Ao montar, recupera a sessão já existente (usuário que já tinha feito login antes).
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      if (data.session?.user) buscarProfile(data.session.user.id)
      setCarregando(false)
    })

    // Escuta mudanças de sessão (login, logout, refresh de token) em tempo real.
    const { data: listener } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao)
      if (novaSessao?.user) {
        buscarProfile(novaSessao.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  const valor = {
    sessao,
    usuario: sessao?.user ?? null,
    profile,
    carregando,
    recarregarProfile: () => sessao?.user && buscarProfile(sessao.user.id),
    logout: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth precisa ser usado dentro de <AuthProvider>')
  return contexto
}
