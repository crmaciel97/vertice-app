const TECNICAS = {
  pomodoro: { label: 'Pomodoro', aviso: 'Intervalo automático: 25 min de foco + 5 min de pausa.' },
  '52_17': { label: '52/17', aviso: 'Intervalo automático: 52 min de foco + 17 min de pausa.' },
  ciclo_90min: { label: 'Ciclo de 90min', aviso: 'Intervalo automático: 90 min de foco + 20 min de pausa.' },
  timeboxing: { label: 'Timeboxing', aviso: null },
  flowtime: { label: 'Flowtime', aviso: 'Sem alternância automática — pare quando perder o foco e faça uma pausa proporcional.' },
  livre: { label: 'Livre', aviso: 'Sem intervalos pré-definidos.' },
}

// Card somente-leitura mostrado durante a sessão em andamento: a técnica já foi
// escolhida na etapa anterior, aqui só lembra qual é e o aviso de intervalo (se houver).
// Timeboxing mostra a duração real configurada pelo aluno, não um texto genérico.
export default function TecnicaEscolhida({ tecnica, configuracaoTimeboxing }) {
  const info = TECNICAS[tecnica] ?? { label: tecnica, aviso: '' }
  const aviso =
    tecnica === 'timeboxing' && configuracaoTimeboxing
      ? `Intervalo automático: ${configuracaoTimeboxing.focoMinutos} min de foco + ${configuracaoTimeboxing.pausaMinutos} min de pausa.`
      : info.aviso

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">TÉCNICA</p>
      <p className="mt-1 font-display text-lg font-semibold text-offwhite">{info.label}</p>
      {aviso && <p className="mt-1 text-xs text-muted">{aviso}</p>}
    </div>
  )
}
