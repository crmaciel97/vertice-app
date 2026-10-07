import { Link } from 'react-router-dom'
import Logo from '../../components/Logo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

const PLANOS = [
  { nome: 'Essencial', preco: '39,90' },
  { nome: 'Performance', preco: '69,90', destaque: true },
  { nome: 'Elite', preco: '119,90' },
]

// Fim do trial: recursos premium bloqueados, mas os dados do usuário são mantidos
// por 90 dias (seção 5) — nunca apagamos nada aqui, só bloqueamos o acesso.
export default function TrialExpired() {
  const { logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Logo size={30} className="mb-8" />

      <div className="w-full max-w-2xl text-center">
        <p className="eyebrow justify-center flex">SEU TRIAL TERMINOU</p>
        <h1 className="mt-3 font-display text-3xl font-bold">Seus dados estão salvos. Escolha um plano para continuar.</h1>
        <p className="mt-3 text-muted">
          Nada foi apagado — seu edital, sessões e progresso ficam guardados por 90 dias.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {PLANOS.map((p) => (
            <div key={p.nome} className={`card ${p.destaque ? 'border-performance-green' : ''}`}>
              <h3 className="font-display font-semibold">{p.nome}</h3>
              <p className="mt-2 whitespace-nowrap">
                <span className="font-display text-2xl font-extrabold">R$ {p.preco}</span>
                <span className="text-sm text-muted">/mês</span>
              </p>
              <button className={p.destaque ? 'btn-primary mt-4 w-full text-sm' : 'btn-secondary mt-4 w-full text-sm'}>
                Assinar
              </button>
            </div>
          ))}
        </div>

        <button onClick={logout} className="mt-8 text-sm text-muted hover:text-offwhite">
          Sair
        </button>
        <Link to="/" className="mt-2 block text-xs text-muted hover:text-offwhite">
          Voltar para a Home
        </Link>
      </div>
    </div>
  )
}
