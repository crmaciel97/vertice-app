import { Link } from 'react-router-dom'
import Icone from '../Icone.jsx'
import {
  PLANOS,
  INCLUSO_EM_TODOS,
  recursosDoPlano,
  formatarReais,
  precoComDesconto,
  blackFridayAtiva,
  BLACK_FRIDAY_PERCENTUAL,
} from '../../data/planos.js'

// Cartões de plano do site público (landing e /pricing). Mostra só o que muda entre
// os planos (concursos e IA), a lista do que todos têm e as regras depois do teste.
export default function CartoesPlanos() {
  const bf = blackFridayAtiva()

  return (
    <div>
      {bf && (
        <p className="mb-6 text-center text-sm font-semibold text-performance-green">
          Black Friday: {BLACK_FRIDAY_PERCENTUAL}% de desconto em todos os planos, só em novembro.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {PLANOS.map((p) => (
          <article
            key={p.id}
            className={`flex flex-col rounded-2xl border bg-graphite p-6 ${
              p.destaque ? 'border-performance-green/60' : 'border-slate'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold">{p.nome}</h3>
              {p.destaque && <span className="badge-acao">Recomendado</span>}
            </div>
            <p className="mt-1 min-h-[40px] text-sm text-muted">{p.resumo}</p>

            <p className="mt-5 flex flex-wrap items-baseline gap-x-1.5">
              {bf && <span className="num text-sm text-muted line-through">R$ {formatarReais(p.precoMensal)}</span>}
              <span className="num font-display text-4xl font-bold tracking-tight">
                R$ {formatarReais(precoComDesconto(p.precoMensal))}
              </span>
              <span className="text-sm text-muted">/mês</span>
            </p>

            <ul className="mt-5 space-y-2 border-t border-slate pt-5 text-sm">
              {recursosDoPlano(p).map((r) => (
                <li key={r} className="flex items-start gap-2 text-offwhite">
                  <Icone nome="check" className="mt-0.5 h-4 w-4 shrink-0 text-performance-green" />
                  {r}
                </li>
              ))}
            </ul>
            <p className="mt-2 flex-1 pl-6 text-xs text-muted">{p.exemploIa}</p>

            <Link to="/signup" className={`mt-6 w-full ${p.destaque ? 'btn-primary' : 'btn-secondary'}`}>
              Testar 7 dias grátis
            </Link>
          </article>
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="rounded-2xl border border-slate p-6">
          <p className="eyebrow text-muted">Em todos os planos</p>
          <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {INCLUSO_EM_TODOS.map((r) => (
              <li key={r} className="flex items-start gap-2 text-offwhite">
                <Icone nome="check" className="mt-0.5 h-4 w-4 shrink-0 text-performance-green" />
                {r}
              </li>
            ))}
          </ul>
        </div>

        <dl className="space-y-4 rounded-2xl border border-slate p-6 text-sm">
          <div>
            <dt className="font-semibold text-offwhite">Depois dos 7 dias</dt>
            <dd className="mt-1 text-muted">O painel pausa e nada é cobrado. Seus dados ficam guardados.</dd>
          </div>
          <div>
            <dt className="font-semibold text-offwhite">Pagamento</dt>
            <dd className="mt-1 text-muted">Mensal, por PIX, boleto ou cartão.</dd>
          </div>
          <div>
            <dt className="font-semibold text-offwhite">Cancelamento</dt>
            <dd className="mt-1 text-muted">Em Configurações, sem multa. Você usa até o fim do mês pago.</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
