import { Link } from 'react-router-dom'
import PerguntasFrequentes from '../../../components/site/PerguntasFrequentes.jsx'

export default function Duvidas() {
  return (
    <>
      <section id="perguntas" className="scroll-mt-20 border-t border-slate px-4 py-16 sm:px-6 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_2fr]">
          <div>
            <p className="eyebrow">Dúvidas</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight md:text-4xl">Perguntas frequentes</h2>
          </div>
          <PerguntasFrequentes />
        </div>
      </section>

      <section className="border-t border-slate px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight">Comece pelo edital.</h2>
            <p className="mt-2 text-muted">Em poucos minutos você tem o checklist e a semana montada.</p>
          </div>
          <Link to="/signup" className="btn-primary w-full md:w-auto">
            Testar 7 dias grátis
          </Link>
        </div>
      </section>
    </>
  )
}
