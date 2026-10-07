const TECNICA_LABEL = {
  pomodoro: 'Pomodoro',
  livre: 'Livre',
  '52_17': '52/17',
  timeboxing: 'Timeboxing',
  ciclo_90min: 'Ciclo de 90min',
  flowtime: 'Flowtime',
  outra: 'Outra',
  nao_informada: 'Não informada',
}

// Compara quantas questões/hora e taxa de acerto cada técnica de estudo rendeu —
// ajuda o aluno a ver se Pomodoro de fato funciona melhor pra ele do que estudo livre.
export default function EficienciaPorTecnica({ dados }) {
  if (!dados || dados.length === 0) return null

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">EFICIÊNCIA POR TÉCNICA</p>
      <div className="mt-3 space-y-3">
        {dados.map((t) => (
          <div key={t.tecnica} className="rounded-lg border border-slate-2 px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-offwhite">{TECNICA_LABEL[t.tecnica] ?? t.tecnica}</span>
              <span className="font-mono text-xs text-muted">{t.sessoes} sessões · {t.horas}h</span>
            </div>
            <div className="mt-1 flex gap-4 font-mono text-xs text-muted">
              <span>{t.questoesPorHora} questões/h</span>
              {t.taxaAcerto !== null && <span className="text-performance-green">{t.taxaAcerto}% de acerto</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
