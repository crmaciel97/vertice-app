import { Link } from 'react-router-dom'
import { Simbolo } from '../../../components/Logo.jsx'

export default function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-28 md:pt-36">
      <div className="mx-auto max-w-5xl text-center">
        <p className="eyebrow justify-center inline-flex items-center gap-2 rounded-full border border-slate bg-graphite/60 px-4 py-1.5">
          <Simbolo size={14} />
          SISTEMA OPERACIONAL DO CONCURSEIRO
        </p>

        <h1 className="mt-8 font-display text-4xl font-extrabold leading-[1.1] tracking-tight md:text-6xl">
          O ponto onde <span className="bg-brand-gradient bg-clip-text text-transparent">esforço</span>
          <br className="hidden md:block" /> vira aprovação.
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Você já tem curso, apostila e PDF avulso. O que falta é saber{' '}
          <span className="text-offwhite">o que estudar agora, por quanto tempo e por quê</span>. O Vértice organiza,
          prioriza e diagnostica seu estudo todos os dias — para qualquer concurso.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link to="/signup" className="btn-primary w-full sm:w-auto">
            Comece grátis por 14 dias
          </Link>
          <Link to="/pricing" className="btn-secondary w-full sm:w-auto">
            Ver planos
          </Link>
        </div>
        <p className="mt-4 font-mono text-xs text-muted">sem cartão de crédito · cancele quando quiser</p>
      </div>

      {/* Mockup do card "Hoje" — a decisão de produto mais importante do Vértice */}
      <div className="mx-auto mt-16 max-w-2xl">
        <div className="card border-slate-2 text-left">
          <div className="flex items-center justify-between">
            <p className="eyebrow">HOJE, SÓ FAÇA ISSO</p>
            <span className="font-mono text-xs text-muted">18 set · quinta</span>
          </div>
          <div className="mt-5 space-y-3">
            {[
              { materia: 'Revisão · Direito Constitucional', tempo: '20 min', tag: 'ATRASADA', tagColor: 'text-amber' },
              { materia: 'Direito Administrativo · Atos administrativos', tempo: '50 min', tag: 'PRIORIDADE', tagColor: 'text-electric-cyan' },
              { materia: 'Questões · Português', tempo: '30 min', tag: 'RETRIEVAL', tagColor: 'text-performance-green' },
            ].map((item) => (
              <div
                key={item.materia}
                className="flex items-center justify-between rounded-xl border border-slate bg-obsidian/60 px-4 py-3"
              >
                <div>
                  <p className="font-display text-sm font-semibold">{item.materia}</p>
                  <p className={`font-mono text-[11px] ${item.tagColor}`}>{item.tag}</p>
                </div>
                <span className="font-mono text-sm text-muted">{item.tempo}</span>
              </div>
            ))}
          </div>
          <button className="btn-primary mt-6 w-full">COMEÇAR</button>
        </div>
      </div>
    </section>
  )
}
