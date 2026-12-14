import { Link } from 'react-router-dom'
import CabecalhoSite from '../../components/site/CabecalhoSite.jsx'
import RodapeSite from '../../components/site/RodapeSite.jsx'
import CartoesPlanos from '../../components/site/CartoesPlanos.jsx'
import PerguntasFrequentes from '../../components/site/PerguntasFrequentes.jsx'
import useTituloPagina from '../../hooks/useTituloPagina.js'

// Planos e dúvidas sobre pagamento. Usa as mesmas peças da landing, para preço,
// limites e respostas nunca divergirem entre as duas páginas.
export default function Pricing() {
  useTituloPagina('Planos')

  return (
    <div className="min-h-screen">
      <CabecalhoSite />
      <main>
        <section className="px-4 pb-16 pt-12 sm:px-6 md:pt-20">
          <div className="mx-auto max-w-6xl">
            <p className="eyebrow">Planos</p>
            <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight md:text-5xl">
              Escolha pelo número de concursos e pelo uso de IA.
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted">
              Todos os planos têm o painel completo. Teste 7 dias no Performance, sem cartão de crédito.
            </p>
            <div className="mt-10">
              <CartoesPlanos />
            </div>
          </div>
        </section>

        <section className="border-t border-slate px-4 py-16 sm:px-6 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight">Perguntas frequentes</h2>
              <Link to="/signup" className="btn-primary mt-6">
                Testar 7 dias grátis
              </Link>
            </div>
            <PerguntasFrequentes />
          </div>
        </section>
      </main>
      <RodapeSite />
    </div>
  )
}
