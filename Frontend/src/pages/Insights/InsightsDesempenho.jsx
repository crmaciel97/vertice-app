import { useEffect, useState } from 'react'
import { bancoDeHorasApi } from '../../services/bancoDeHorasApi.js'
import { errorNotebookApi } from '../../services/errorNotebookApi.js'
import { insightsApi } from '../../services/insightsApi.js'
import { desempenhoApi } from '../../services/desempenhoApi.js'

const MOTIVO_LABEL = {
  nao_sabia: 'não sabia',
  esqueci: 'esqueceu',
  confundi_conceitos: 'confundiu conceitos',
  interpretacao: 'interpretação',
  calculo: 'cálculo',
  desatencao: 'desatenção',
  chute: 'chute',
  estrategia: 'estratégia',
}

const MOTIVO_PRIORIZAR_LABEL = {
  cobertura_baixa: 'cobertura baixa no Edital',
  desempenho_fraco: 'muitos assuntos classificados como fracos nos últimos simulados',
  dominio_baixo: 'domínio baixo nas questões respondidas',
}

const TECNICA_LABEL = {
  pomodoro: 'Pomodoro',
  livre: 'Livre',
  '52_17': '52/17',
  timeboxing: 'Timeboxing',
  ciclo_90min: 'Ciclo de 90min',
  flowtime: 'Flowtime',
  outra: 'Outra',
}

// Item 13/12 + pedido do usuário de "mais informações sobre o que pode ser melhorado":
// cruza cobertura+desempenho (matérias fracas), tempo sem revisar (assuntos parados),
// caderno de erros (padrão de erro) e eficiência por técnica de estudo — tudo cruzando
// dados que já existem em outras telas, sem recalcular nada do zero.
export default function InsightsDesempenho({ targetExamId, aoCarregar }) {
  const [planejadoXRealizado, setPlanejadoXRealizado] = useState(null)
  const [errosInsights, setErrosInsights] = useState(null)
  const [insightDesempenho, setInsightDesempenho] = useState(null)
  const [eficienciaPorTecnica, setEficienciaPorTecnica] = useState([])

  useEffect(() => {
    bancoDeHorasApi.planejadoXRealizado().then(setPlanejadoXRealizado)
    errorNotebookApi.insights().then(setErrosInsights)
    desempenhoApi.obter('90d', targetExamId).then((d) => setEficienciaPorTecnica(d.eficienciaPorTecnica ?? []))
    if (targetExamId) insightsApi.desempenho(targetExamId).then(setInsightDesempenho)
  }, [targetExamId])

  const materiasParaPriorizar = insightDesempenho?.materiasParaPriorizar ?? []
  const assuntosParados = insightDesempenho?.assuntosParados ?? []

  const tecnicaMaisEficiente =
    eficienciaPorTecnica.length >= 2
      ? eficienciaPorTecnica.filter((t) => t.taxaAcerto !== null).sort((a, b) => b.taxaAcerto - a.taxaAcerto)[0]
      : null

  // Repassa os dados já carregados aqui pro componente pai (SinteseOrientador), sem
  // duplicar as chamadas de API.
  useEffect(() => {
    if (insightDesempenho) aoCarregar?.({ materiasParaPriorizar, assuntosParados })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [insightDesempenho])

  const temInsights =
    materiasParaPriorizar.length > 0 ||
    assuntosParados.length > 0 ||
    (planejadoXRealizado?.insights?.length ?? 0) > 0 ||
    (errosInsights && !errosInsights.semDados && errosInsights.porDisciplina.length > 0) ||
    tecnicaMaisEficiente

  if (!temInsights) return null

  return (
    <div className="mt-6 space-y-3">
      <p className="eyebrow">O QUE PODE MELHORAR</p>

      {materiasParaPriorizar.map((m) => (
        <div key={m.disciplina} className="card border-danger/20 bg-danger/5">
          <p className="text-sm text-offwhite">
            <span className="font-medium">{m.disciplina}</span> precisa de mais atenção — {MOTIVO_PRIORIZAR_LABEL[m.motivo]}
            {m.motivo === 'cobertura_baixa' && ` (${m.cobertura}% coberto)`}
            {m.motivo === 'dominio_baixo' && ` (domínio estimado ${m.dominio}%)`}
            {m.motivo === 'desempenho_fraco' && ` (${m.percentualFraco}% dos assuntos)`}.
          </p>
        </div>
      ))}

      {assuntosParados.length > 0 && (
        <div className="card border-amber/20 bg-amber/5">
          <p className="text-sm text-offwhite">
            <span className="font-medium">{assuntosParados.length} assunto(s)</span> sem revisão há mais de 3 semanas:
          </p>
          <ul className="mt-2 space-y-1">
            {assuntosParados.slice(0, 5).map((a, i) => (
              <li key={i} className="text-xs text-muted">
                {a.disciplina} — {a.assunto}
                {a.subassunto && ` (${a.subassunto})`}: <span className="text-amber">{a.diasSemTocar} dias</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tecnicaMaisEficiente && (
        <div className="card border-electric-cyan/20 bg-electric-cyan/5">
          <p className="text-sm text-offwhite">
            Sua técnica com melhor taxa de acerto é{' '}
            <span className="font-medium">{TECNICA_LABEL[tecnicaMaisEficiente.tecnica] ?? tecnicaMaisEficiente.tecnica}</span> (
            {tecnicaMaisEficiente.taxaAcerto}% de acerto, {tecnicaMaisEficiente.questoesPorHora} questões/h) — considere usá-la com
            mais frequência.
          </p>
        </div>
      )}

      {planejadoXRealizado?.insights.map((texto, i) => (
        <div key={`pxr-${i}`} className="card border-electric-cyan/20 bg-electric-cyan/5">
          <p className="text-sm text-offwhite">{texto}</p>
        </div>
      ))}

      {errosInsights &&
        !errosInsights.semDados &&
        errosInsights.porDisciplina.map((d) => (
          <div key={d.disciplina} className="card border-amber/20 bg-amber/5">
            <p className="text-sm text-offwhite">
              <span className="font-display font-semibold text-amber">{d.percentualMotivoPrincipal}%</span> dos seus erros em{' '}
              <span className="font-medium">{d.disciplina}</span> são por {MOTIVO_LABEL[d.motivoPrincipal] ?? d.motivoPrincipal} —
              vale focar nisso na próxima revisão.
            </p>
          </div>
        ))}
    </div>
  )
}
