import CartoesPlanos from '../../../components/site/CartoesPlanos.jsx'

export default function Planos() {
  return (
    <section id="planos" className="scroll-mt-20 border-t border-slate px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">Planos</p>
        <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight md:text-4xl">
          Todos os planos têm o painel completo.
        </h2>
        <p className="mt-4 max-w-2xl text-muted">
          O que muda é quantos concursos você acompanha e quanto usa de IA por mês. O teste de 7 dias é no Performance.
        </p>
        <div className="mt-10">
          <CartoesPlanos />
        </div>
      </div>
    </section>
  )
}
