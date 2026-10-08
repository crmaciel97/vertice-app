// Pedido do usuário: "assim como as horas, quantas questões ele já fez (distinguindo
// também questões de simulado e exercícios de matérias)". Soma duas fontes que nunca se
// cruzam no banco — study_sessions.questoes_feitas (exercícios avulsos digitados ao
// fechar sessão) e question_attempts com mock_exam_id (granular, de simulados).
export default function CardContagemQuestoes({ contagem }) {
  if (!contagem) return null

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">QUESTÕES RESOLVIDAS</p>
      <p className="mt-1 font-mono text-3xl font-bold text-offwhite">
        {contagem.geral.total}
        {contagem.geral.percentualAcerto !== null && (
          <span className="ml-2 text-base font-normal text-performance-green">{contagem.geral.percentualAcerto}% certas</span>
        )}
      </p>
      <div className="mt-2 flex gap-4 text-xs text-muted">
        <span>
          Exercícios: <span className="text-offwhite">{contagem.exercicios.total}</span>
        </span>
        <span>
          Simulados: <span className="text-offwhite">{contagem.simulados.total}</span>
        </span>
      </div>
    </div>
  )
}
