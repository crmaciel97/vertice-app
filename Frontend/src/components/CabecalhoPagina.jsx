// Cabeçalho de página padrão (eyebrow + título com destaque opcional + subtítulo e
// ações à direita). Dá consistência visual entre todas as telas internas.
export default function CabecalhoPagina({ eyebrow, titulo, destaque, subtitulo, acoes }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
          {titulo} {destaque && <span className="text-gradient">{destaque}</span>}
        </h1>
        {subtitulo && <p className="mt-1.5 max-w-xl text-sm text-muted">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-shrink-0 items-center gap-2">{acoes}</div>}
    </div>
  )
}
