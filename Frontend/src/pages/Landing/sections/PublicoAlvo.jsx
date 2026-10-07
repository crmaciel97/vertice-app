const CARREIRAS = [
  'Fiscal e tributária (Receita Federal, SEFAZ, TCU, CGU)',
  'Tribunais e carreiras jurídicas (TRFs, TRTs)',
  'Segurança pública e policiais (PF, PRF)',
  'Controle e gestão',
  'Bancária, administrativa, legislativa (Câmara, Senado)',
  'Concursos nacionais (CNU) e militares',
  'Concursos estaduais e municipais',
]

export default function PublicoAlvo() {
  return (
    <section className="border-t border-slate px-6 py-24">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2 md:items-center">
        <div className="order-2 overflow-hidden rounded-2xl border border-slate md:order-1">
          <img
            src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=900&q=80"
            alt="Concurseiro estudando em biblioteca com pilha de livros"
            className="h-full w-full object-cover grayscale"
            loading="lazy"
          />
        </div>
        <div className="order-1 md:order-2">
          <p className="eyebrow">PARA QUEM É</p>
          <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">
            Não importa a carreira. O sistema se adapta ao seu edital.
          </h2>
          <ul className="mt-6 space-y-3">
            {CARREIRAS.map((c) => (
              <li key={c} className="flex items-start gap-3 text-sm text-muted">
                <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-electric-cyan" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
