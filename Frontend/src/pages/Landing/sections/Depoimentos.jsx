import { DEPOIMENTOS } from '../../../data/site.js'

// Só aparece com depoimento real e autorizado (data/site.js). Sem dado, não renderiza.
export default function Depoimentos() {
  if (DEPOIMENTOS.length === 0) return null

  return (
    <section id="depoimentos" className="border-t border-slate px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">Quem usa</p>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {DEPOIMENTOS.map((d) => (
            <figure key={d.nome} className="border-l-2 border-slate-2 pl-5">
              <blockquote className="text-lg leading-relaxed text-offwhite">“{d.texto}”</blockquote>
              <figcaption className="mt-4 text-sm text-muted">
                <span className="font-semibold text-offwhite">{d.nome}</span> · {d.concurso}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
