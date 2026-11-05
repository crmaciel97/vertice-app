import { useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../Landing/sections/Header.jsx'
import Footer from '../Landing/sections/Footer.jsx'
import FundoTec from '../Landing/sections/FundoTec.jsx'
import { PLANOS, formatarReais, precoMensalNoAnual, precoComDesconto, blackFridayAtiva, BLACK_FRIDAY_PERCENTUAL } from '../../data/planos.js'
import useTituloPagina from '../../hooks/useTituloPagina.js'

const FAQ = [
  {
    q: 'Como funcionam os 14 dias grátis?',
    r: 'Você testa o plano Performance por 14 dias sem cartão de crédito. Se não continuar, nada é cobrado — e seus dados ficam salvos caso volte.',
  },
  {
    q: 'As questões dos simulados são de provas reais?',
    r: 'Sim. O banco usa questões de provas anteriores do seu concurso e de bancas similares, identificadas pela procedência. Você também pode gerar questões de treino por IA, sempre marcadas como tal.',
  },
  {
    q: 'Serve para qualquer concurso e qualquer banca?',
    r: 'Sim. O Vértice se adapta ao seu edital, à sua banca e ao seu nível — de concursos municipais a federais.',
  },
  {
    q: 'Posso trocar de plano ou cancelar quando quiser?',
    r: 'Sim, a qualquer momento, sem multa. No upgrade você passa a ter os recursos do novo plano na hora.',
  },
  {
    q: 'O que é a Vértice IA?',
    r: 'É o tutor de questões: explica a resolução passo a passo, com fórmulas matemáticas bem renderizadas e gráficos de função desenhados — sem se passar por prova real.',
  },
]

export default function Pricing() {
  useTituloPagina('Planos')
  const [anual, setAnual] = useState(true)
  const bf = blackFridayAtiva()

  return (
    <div className="min-h-screen">
      <Header />

      <section className="relative overflow-hidden px-6 pb-16 pt-20 md:pt-28">
        <FundoTec />
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow justify-center flex">PLANOS</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Invista no que <span className="text-gradient">decide sua aprovação.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
            Comece grátis por 14 dias no Performance. Sem cartão de crédito, cancele quando quiser.
          </p>

          {bf && (
            <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-performance-green/40 bg-performance-green/10 px-4 py-1.5 text-sm font-semibold text-performance-green">
              🔥 Black Friday — {BLACK_FRIDAY_PERCENTUAL}% off em todos os planos, só em novembro
            </div>
          )}

          {/* Toggle mensal/anual */}
          <div className="mt-8 inline-flex items-center gap-1 rounded-full border border-slate-2 bg-graphite/60 p-1">
            <button
              onClick={() => setAnual(false)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                !anual ? 'bg-performance-green/15 text-performance-green' : 'text-muted'
              }`}
            >
              Mensal
            </button>
            <button
              onClick={() => setAnual(true)}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                anual ? 'bg-performance-green/15 text-performance-green' : 'text-muted'
              }`}
            >
              Anual
              <span className="rounded-full bg-performance-green/20 px-1.5 py-0.5 font-mono text-[10px] text-performance-green">
                2 meses grátis
              </span>
            </button>
          </div>
        </div>

        {/* Cards de plano */}
        <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
          {PLANOS.map((p) => {
            // Base já com Black Friday (quando na janela); depois aplica o fator anual.
            const base = precoComDesconto(p.precoMensal)
            const mensal = anual ? precoMensalNoAnual(base) : base
            const mensalCheio = anual ? precoMensalNoAnual(p.precoMensal) : p.precoMensal
            return (
              <div
                key={p.id}
                className={`flex flex-col ${
                  p.destaque ? 'card border-performance-green ring-glow md:-translate-y-2' : 'card-hover'
                }`}
              >
                {p.destaque && (
                  <span className="mb-3 self-start rounded-full bg-performance-green/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-performance-green">
                    MAIS VENDIDO
                  </span>
                )}
                <p className="font-display text-lg font-bold">{p.nome}</p>
                <p className="mt-1 text-sm text-muted">{p.resumo}</p>

                <div className="mt-5">
                  {bf && (
                    <p className="font-mono text-xs text-muted">
                      de <span className="line-through">R$ {formatarReais(mensalCheio)}</span> por
                    </p>
                  )}
                  <span className="font-mono text-sm text-muted">R$</span>
                  <span className="font-display text-4xl font-bold">{formatarReais(mensal)}</span>
                  <span className="text-sm text-muted">/mês</span>
                  {anual && (
                    <p className="mt-1 font-mono text-[11px] text-electric-cyan">
                      cobrado R$ {formatarReais(mensal * 12)}/ano
                    </p>
                  )}
                </div>

                <Link
                  to="/signup"
                  className={`mt-5 w-full ${p.destaque ? 'btn-primary' : 'btn-secondary'}`}
                >
                  Começar grátis
                </Link>

                <ul className="mt-6 space-y-2.5 text-sm">
                  {p.recursos.map((r) => (
                    <li key={r} className="flex items-start gap-2 text-offwhite">
                      <span className="mt-0.5 text-performance-green">✓</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <p className="mx-auto mt-8 max-w-xl text-center text-xs text-muted">
          Todos os planos incluem atualizações contínuas. Preços em reais. Você pode trocar de plano ou cancelar a qualquer
          momento.
        </p>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate px-6 py-20">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-center font-display text-2xl font-bold md:text-3xl">Perguntas frequentes</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="card-hover group">
                <summary className="flex cursor-pointer list-none items-center justify-between font-display text-sm font-semibold text-offwhite">
                  {item.q}
                  <span className="text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted">{item.r}</p>
              </details>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-performance-green/30 bg-performance-green/5 p-8 text-center">
            <h3 className="font-display text-xl font-bold">Pronto para estudar com direção?</h3>
            <p className="mt-2 text-sm text-muted">14 dias grátis. Sem cartão. Cancele quando quiser.</p>
            <Link to="/signup" className="btn-primary mt-5 inline-flex">
              Comece grátis agora
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
