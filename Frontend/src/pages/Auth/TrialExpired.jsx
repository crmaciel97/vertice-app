import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../../components/Logo.jsx'
import ModalCheckout from '../../components/ModalCheckout.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { PLANOS, recursosDoPlano, formatarReais, precoComDesconto, blackFridayAtiva, BLACK_FRIDAY_PERCENTUAL } from '../../data/planos.js'

// Fim do trial: recursos premium bloqueados, mas os dados do usuário são mantidos
// por 90 dias (seção 5) — nunca apagamos nada aqui, só bloqueamos o acesso. Daqui o
// aluno assina de verdade (checkout Asaas), pois já está logado.
export default function TrialExpired() {
  const { logout } = useAuth()
  const [planoEscolhido, setPlanoEscolhido] = useState(null)
  const bf = blackFridayAtiva()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Logo size={30} className="mb-8" />

      <div className="w-full max-w-2xl text-center">
        <p className="eyebrow justify-center flex">SEU TRIAL TERMINOU</p>
        <h1 className="mt-3 font-display text-3xl font-bold">Seus dados estão salvos. Escolha um plano para continuar.</h1>
        <p className="mt-3 text-muted">Nada foi apagado — seu edital, sessões e progresso ficam guardados por 90 dias.</p>

        {bf && (
          <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-performance-green/40 bg-performance-green/10 px-4 py-1.5 text-sm font-semibold text-performance-green">
            Black Friday: {BLACK_FRIDAY_PERCENTUAL}% off em todos os planos, só em novembro
          </div>
        )}

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {PLANOS.map((p) => {
            const precoFinal = precoComDesconto(p.precoMensal)
            return (
              <div key={p.id} className={`card ${p.destaque ? 'border-performance-green ring-1 ring-performance-green/30' : ''}`}>
                <h3 className="font-display font-semibold">{p.nome}</h3>
                <p className="mt-2 whitespace-nowrap">
                  {bf && (
                    <span className="mr-1.5 text-sm text-muted line-through">R$ {formatarReais(p.precoMensal)}</span>
                  )}
                  <span className="font-display text-2xl font-extrabold">R$ {formatarReais(precoFinal)}</span>
                  <span className="text-sm text-muted">/mês</span>
                </p>
                <ul className="mt-3 space-y-1 text-xs text-muted">
                  {recursosDoPlano(p).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <button
                  onClick={() => setPlanoEscolhido({ id: p.id, nome: p.nome, precoExibido: precoFinal })}
                  className={p.destaque ? 'btn-primary mt-4 w-full text-sm' : 'btn-secondary mt-4 w-full text-sm'}
                >
                  Assinar
                </button>
              </div>
            )
          })}
        </div>

        <button onClick={logout} className="mt-8 text-sm text-muted hover:text-offwhite">
          Sair
        </button>
        <Link to="/" className="mt-2 block text-xs text-muted hover:text-offwhite">
          Voltar para a Home
        </Link>
      </div>

      <ModalCheckout plano={planoEscolhido} aoFechar={() => setPlanoEscolhido(null)} />
    </div>
  )
}
