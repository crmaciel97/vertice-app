import { useEffect, useState } from 'react'
import { api } from '../../services/api.js'
import { supabase } from '../../services/supabaseClient.js'
import { useAuth } from '../../context/AuthContext.jsx'
import EditarPerfil from './EditarPerfil.jsx'
import CabecalhoPagina from '../../components/CabecalhoPagina.jsx'
import ConfirmarAcao from '../../components/ConfirmarAcao.jsx'

const LABEL_PLANO = { trial: 'Trial (Performance completo)', essencial: 'Essencial', performance: 'Performance', elite: 'Elite' }

// A IA do Vértice usa uma chave única do Backend (OPENAI_API_KEY) — não existe mais
// conexão de chave própria por usuário (BYOK removido). O controle de acesso é por
// créditos mensais do plano, mostrados aqui como barra de progresso.
export default function Configuracoes() {
  const { usuario, profile, logout } = useAuth()
  const [uso, setUso] = useState(null)
  const [resetEnviado, setResetEnviado] = useState(false)
  const [enviandoReset, setEnviandoReset] = useState(false)
  const [confirmarSair, setConfirmarSair] = useState(false)

  useEffect(() => {
    api.get('/uso-ia').then(setUso).catch(() => setUso(null))
  }, [])

  async function enviarResetSenha() {
    if (!usuario?.email) return
    setEnviandoReset(true)
    try {
      await supabase.auth.resetPasswordForEmail(usuario.email, {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      })
      setResetEnviado(true)
    } finally {
      setEnviandoReset(false)
    }
  }

  const percentualUsado = uso ? Math.min(100, Math.round((uso.usados / uso.limite) * 100)) : 0
  const perto = percentualUsado >= 80

  return (
    <div className="mx-auto max-w-2xl">
      <CabecalhoPagina eyebrow="CONFIGURAÇÕES" titulo="Conta e uso" />

      <div className="card border-slate-2">
        <h2 className="font-display font-semibold">Sua conta</h2>
        <p className="mt-2 text-sm text-muted">{usuario?.email}</p>
        <p className="mt-1 text-xs text-muted">Plano: {LABEL_PLANO[profile?.plano ?? 'trial']}</p>
      </div>

      <div className="mt-6">
        <EditarPerfil />
      </div>

      <div className="card mt-6 border-slate-2">
        <p className="eyebrow">INTELIGÊNCIA ARTIFICIAL</p>
        <h2 className="mt-2 font-display font-semibold">Uso de IA este mês</h2>
        <p className="mt-2 text-sm text-muted">
          Todo o Tutor de Questões, extração de edital e geração de simulados usam a IA do Vértice — nenhuma chave
          própria é necessária.
        </p>

        {uso && (
          <div className="mt-5">
            <div className="flex items-center justify-between font-mono text-sm">
              <span className={perto ? 'text-amber' : 'text-offwhite'}>
                {uso.usados}/{uso.limite} créditos
              </span>
              <span className="text-muted">{percentualUsado}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate">
              <div
                className={`h-full transition-all ${perto ? 'bg-amber' : 'bg-performance-green'}`}
                style={{ width: `${percentualUsado}%` }}
              />
            </div>
            {percentualUsado >= 100 && (
              <p className="mt-3 text-sm text-danger">
                Você atingiu o limite de IA do seu plano este mês —{' '}
                <a href="/pricing" className="underline">
                  fazer upgrade
                </a>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Segurança */}
      <div className="card mt-6 border-slate-2">
        <p className="eyebrow">SEGURANÇA</p>
        <h2 className="mt-2 font-display font-semibold">Senha</h2>
        <p className="mt-2 text-sm text-muted">
          Enviamos um link seguro para o seu e-mail para você definir uma nova senha.
        </p>
        {resetEnviado ? (
          <p className="mt-3 rounded-lg border border-performance-green/30 bg-performance-green/5 px-3 py-2 text-sm text-performance-green">
            Link enviado para {usuario?.email}. Confira sua caixa de entrada (e o spam).
          </p>
        ) : (
          <button onClick={enviarResetSenha} disabled={enviandoReset} className="btn-secondary mt-3 disabled:opacity-60">
            {enviandoReset ? 'Enviando...' : 'Redefinir minha senha'}
          </button>
        )}
      </div>

      {/* Sair */}
      <div className="mt-6 text-center">
        <button onClick={() => setConfirmarSair(true)} className="text-sm text-muted transition hover:text-danger">
          Sair da conta
        </button>
      </div>

      <ConfirmarAcao
        aberto={confirmarSair}
        titulo="Sair da conta"
        mensagem="Você vai precisar fazer login novamente para voltar a usar o Vértice."
        textoConfirmar="Sair"
        aoConfirmar={logout}
        aoCancelar={() => setConfirmarSair(false)}
      />
    </div>
  )
}
