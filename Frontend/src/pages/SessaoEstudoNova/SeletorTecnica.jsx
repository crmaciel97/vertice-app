const TECNICAS = [
  { valor: 'pomodoro', label: 'Pomodoro', desc: '25 min de foco + 5 min de pausa' },
  { valor: '52_17', label: '52/17', desc: '52 min de foco + 17 min de pausa' },
  { valor: 'ciclo_90min', label: 'Ciclo de 90min', desc: '90 min de foco + 20 min de pausa (ciclo ultradiano)' },
  { valor: 'timeboxing', label: 'Timeboxing', desc: 'Bloco de tempo fixo definido por você' },
  { valor: 'flowtime', label: 'Flowtime', desc: 'Estuda até perder o foco, pausa proporcional ao tempo focado' },
  { valor: 'livre', label: 'Livre', desc: 'Sem intervalos pré-definidos' },
]

// Timeboxing exige que o aluno defina a duração do bloco de foco e do intervalo antes
// de começar — sem isso, o cronômetro não sabia quando alternar (bug: virava um
// cronômetro corrido igual ao "Livre", apesar do texto prometer "bloco definido por você").
export default function SeletorTecnica({ valor, aoMudar, configuracaoTimeboxing, aoMudarConfiguracaoTimeboxing }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {TECNICAS.map((t) => (
          <button
            key={t.valor}
            onClick={() => aoMudar(t.valor)}
            className={`rounded-lg border px-3 py-3 text-left transition ${
              valor === t.valor ? 'border-performance-green bg-performance-green/10' : 'border-slate-2'
            }`}
          >
            <p className={`font-display text-sm font-semibold ${valor === t.valor ? 'text-performance-green' : 'text-offwhite'}`}>
              {t.label}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">{t.desc}</p>
          </button>
        ))}
      </div>

      {valor === 'timeboxing' && (
        <div className="mt-3 flex items-end gap-3 rounded-lg border border-slate-2 p-3">
          <label className="flex-1">
            <span className="text-xs text-muted">Duração do bloco (min)</span>
            <input
              type="number"
              min={1}
              value={configuracaoTimeboxing.focoMinutos}
              onChange={(e) => aoMudarConfiguracaoTimeboxing({ ...configuracaoTimeboxing, focoMinutos: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite focus:outline-none"
            />
          </label>
          <label className="flex-1">
            <span className="text-xs text-muted">Pausa entre blocos (min)</span>
            <input
              type="number"
              min={0}
              value={configuracaoTimeboxing.pausaMinutos}
              onChange={(e) => aoMudarConfiguracaoTimeboxing({ ...configuracaoTimeboxing, pausaMinutos: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite focus:outline-none"
            />
          </label>
        </div>
      )}
    </div>
  )
}
