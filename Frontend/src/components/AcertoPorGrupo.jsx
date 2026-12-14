// Lista de taxa de acerto por grupo (matéria ou banca), da pior para a melhor.
// Barra + número: lida sem depender só da cor. Abaixo de 50% é erro, até 70% alerta.
export default function AcertoPorGrupo({ titulo, itens, campo }) {
  if (!itens?.length) return null

  return (
    <div>
      <p className="eyebrow text-muted">{titulo}</p>
      <ul className="mt-3 space-y-2.5">
        {itens.map((m) => {
          const cor = m.percentualAcerto >= 70 ? 'bg-electric-cyan' : m.percentualAcerto >= 50 ? 'bg-amber' : 'bg-danger'
          return (
            <li key={m[campo]} className="grid grid-cols-[minmax(0,6.5rem)_1fr_auto] items-center gap-2 sm:grid-cols-[minmax(0,9rem)_1fr_auto] sm:gap-3 text-sm">
              <span className="truncate text-offwhite" title={m[campo]}>
                {m[campo]}
              </span>
              <span className="barra-progresso" aria-hidden="true">
                <span className={cor} style={{ width: `${m.percentualAcerto}%` }} />
              </span>
              <span className="num text-right text-xs text-muted">
                <span className="font-semibold text-offwhite">{m.percentualAcerto}%</span> · {m.totalAcertos}/{m.totalQuestoes}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
