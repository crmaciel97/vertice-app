import { Link } from 'react-router-dom'
import Icone from '../../../components/Icone.jsx'
import { TelaHoje } from '../../../components/site/TelasProduto.jsx'
import { BANCO_DE_PROVAS } from '../../../data/site.js'

export default function Topo() {
  return (
    <section className="px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow">Organizador de estudos para concursos</p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            Abra o Vértice e saiba o que estudar hoje.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Envie o edital do seu concurso. O Vértice transforma o edital em checklist, monta o cronograma com as horas que
            você tem e traz de volta o que você errou na hora de revisar.{' '}
            <span className="text-offwhite">O estudo continua sendo seu. O Vértice cuida do planejamento.</span>
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/signup" className="btn-primary">
              Testar 7 dias grátis
              <Icone nome="seta" className="h-4 w-4" />
            </Link>
            <a href="#planos" className="btn-secondary">
              Ver planos
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">Sem cartão de crédito. Nada é cobrado ao fim do teste.</p>

          {BANCO_DE_PROVAS && (
            <p className="mt-8 border-t border-slate pt-5 text-sm text-muted">
              <span className="num font-display text-lg font-bold text-offwhite">
                {BANCO_DE_PROVAS.questoes.toLocaleString('pt-BR')}
              </span>{' '}
              questões de{' '}
              <span className="num font-semibold text-offwhite">{BANCO_DE_PROVAS.provas.toLocaleString('pt-BR')}</span>{' '}
              provas anteriores no banco, com a origem de cada uma.
            </p>
          )}
        </div>

        <TelaHoje className="mx-auto w-full max-w-md lg:max-w-none" />
      </div>
    </section>
  )
}
