import Icone from './Icone.jsx'

// Cartão de métrica/KPI reutilizável, com acento de cor na borda superior, ícone
// opcional e hover sutil. Usado no Dashboard e onde houver números de destaque.
const ACENTOS = {
  verde: { borda: 'before:bg-performance-green', texto: 'text-performance-green' },
  ciano: { borda: 'before:bg-electric-cyan', texto: 'text-electric-cyan' },
  ambar: { borda: 'before:bg-amber', texto: 'text-amber' },
  neutro: { borda: 'before:bg-slate-2', texto: 'text-offwhite' },
}

export default function CartaoKPI({ eyebrow, valor, legenda, icone, acento = 'neutro' }) {
  const a = ACENTOS[acento] ?? ACENTOS.neutro
  return (
    <div
      className={`card-hover relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:content-[''] ${a.borda}`}
    >
      <div className="flex items-start justify-between">
        <p className="eyebrow">{eyebrow}</p>
        {icone && <Icone nome={icone} className={`h-4 w-4 ${a.texto} opacity-70`} />}
      </div>
      <p className={`num mt-2 font-display text-3xl font-bold tracking-tight ${a.texto}`}>{valor}</p>
      {legenda && <p className="mt-1 text-xs text-muted">{legenda}</p>}
    </div>
  )
}
