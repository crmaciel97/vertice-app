const PASSOS = [
  {
    titulo: 'Envie o edital',
    texto: 'Mande o PDF. O Vértice separa matérias e tópicos, e você revisa a lista antes de salvar.',
  },
  {
    titulo: 'Diga quanto tempo tem',
    texto: 'Informe as horas por dia. O Vértice distribui as matérias na semana pelo peso no edital.',
  },
  {
    titulo: 'Estude e registre',
    texto: 'Use o cronômetro e resolva questões. O que você errou volta para revisão.',
  },
]

export default function ComoFunciona() {
  return (
    <section id="como-funciona" className="scroll-mt-20 border-t border-slate px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">Como funciona</p>
        <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight md:text-4xl">
          Três passos entre o edital e a primeira sessão.
        </h2>

        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className="border-t-2 border-slate-2 pt-5">
              <span className="num font-display text-4xl font-bold text-performance-green">{i + 1}</span>
              <h3 className="mt-3 font-display text-xl font-semibold">{p.titulo}</h3>
              <p className="mt-2 leading-relaxed text-muted">{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
