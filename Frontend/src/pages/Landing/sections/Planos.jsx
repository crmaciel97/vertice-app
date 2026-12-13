import { Link } from 'react-router-dom'
import { PLANOS, formatarReais, precoComDesconto, blackFridayAtiva, BLACK_FRIDAY_PERCENTUAL } from '../../../data/planos.js'

// Seção de Planos da landing. Usa a fonte única de planos (data/planos.js), a mesma
// da página /pricing, para preços e recursos nunca divergirem entre as duas telas.
export default function Planos() {
  const bf = blackFridayAtiva()
  return (
    <section id="planos" className="border-t border-slate px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="eyebrow justify-center flex">PLANOS</p>
          <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">7 dias grátis no plano Performance.</h2>
          <p className="mt-4 text-muted">Sem cartão de crédito. Cancele quando quiser. Anual com ~2 meses grátis.</p>
          {bf && (
            <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-performance-green/40 bg-performance-green/10 px-4 py-1.5 text-sm font-semibold text-performance-green">
              🔥 Black Friday — {BLACK_FRIDAY_PERCENTUAL}% off, só em novembro
            </div>
          )}
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PLANOS.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col ${
                p.destaque ? 'card border-performance-green ring-1 ring-performance-green/30 md:-translate-y-2' : 'card-hover'
              }`}
            >
              {p.destaque && (
                <span className="mb-3 w-fit rounded-full bg-performance-green/10 px-3 py-1 font-mono text-[11px] text-performance-green">
                  MAIS VENDIDO
                </span>
              )}
              <h3 className="font-display text-xl font-bold">{p.nome}</h3>
              <p className="mt-2 whitespace-nowrap">
                {bf && <span className="mr-1.5 text-sm text-muted line-through">R$ {formatarReais(p.precoMensal)}</span>}
                <span className="font-display text-2xl font-extrabold sm:text-3xl">R$ {formatarReais(precoComDesconto(p.precoMensal))}</span>
                <span className="text-sm text-muted">/mês</span>
              </p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {p.recursos.map((r) => (
                  <li key={r} className="flex items-start gap-2 text-sm text-muted">
                    <span className="mt-1 text-performance-green">✓</span>
                    {r}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className={p.destaque ? 'btn-primary mt-8 w-full' : 'btn-secondary mt-8 w-full'}>
                Começar grátis
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link to="/pricing" className="text-sm text-electric-cyan hover:underline">
            Ver comparação completa e perguntas frequentes →
          </Link>
        </div>
      </div>
    </section>
  )
}
