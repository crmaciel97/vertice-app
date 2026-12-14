import { useState } from 'react'
import { errorNotebookApi } from '../../services/errorNotebookApi.js'

const LETRAS = ['a', 'b', 'c', 'd', 'e']

function BotaoCadernoErros({ questao }) {
  const [estado, setEstado] = useState('idle') // idle | enviando | enviado

  async function adicionar() {
    setEstado('enviando')
    await errorNotebookApi.criar({
      disciplina: questao.disciplina ?? 'Disciplina não identificada',
      assunto: questao.assunto,
      subassunto: questao.subassunto,
      questionAttemptId: questao.questionAttemptId,
      questao: questao.enunciado,
      respostaIa: questao.justificativa,
    })
    setEstado('enviado')
  }

  if (estado === 'enviado') {
    return <span className="text-xs text-performance-green">Adicionado ao caderno de erros</span>
  }

  return (
    <button onClick={adicionar} disabled={estado === 'enviando'} className="text-xs text-electric-cyan hover:underline disabled:opacity-60">
      {estado === 'enviando' ? 'Adicionando...' : '+ Adicionar ao Caderno de Erros'}
    </button>
  )
}

function CardQuestaoResultado({ questao, indice, jaNoCaderno }) {
  return (
    <div className={`card border-slate-2 ${questao.acertou ? '' : 'border-danger/30'}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-xs text-muted">QUESTÃO {indice + 1}</p>
        <span className={`text-xs font-medium ${questao.acertou ? 'text-performance-green' : 'text-danger'}`}>
          {questao.acertou ? 'Acertou' : 'Errou'}
        </span>
      </div>

      {questao.enunciado && <p className="mt-2 text-sm leading-relaxed">{questao.enunciado}</p>}

      <div className="mt-3 space-y-1.5">
        {(questao.alternativas ?? []).map((alt, i) => {
          const letra = LETRAS[i]
          const eDada = questao.respostaDada === letra
          const eCorreta = questao.respostaCorreta === letra
          let estiloLinha = 'border-slate-2'
          if (eCorreta) estiloLinha = 'border-performance-green bg-performance-green/5'
          else if (eDada) estiloLinha = 'border-danger bg-danger/5'
          return (
            <div key={letra} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${estiloLinha}`}>
              <span className="font-mono text-muted">{letra})</span>
              <span className="flex-1">{alt}</span>
              {eCorreta && <span className="text-xs text-performance-green">correta</span>}
              {eDada && !eCorreta && <span className="text-xs text-danger">sua resposta</span>}
            </div>
          )
        })}
        {!questao.respostaDada && <p className="text-xs text-muted">Você não respondeu esta questão.</p>}
      </div>

      {!questao.acertou && questao.justificativa && (
        <div className="mt-3 rounded-lg bg-slate/40 px-3 py-2">
          <p className="font-mono text-[11px] text-muted">RESOLUÇÃO</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{questao.justificativa}</p>
        </div>
      )}

      {!questao.acertou && questao.respostaDada && jaNoCaderno ? (
        <p className="mt-3 border-t border-slate pt-3 text-xs text-muted">Já está no caderno de erros.</p>
      ) : !questao.acertou && (
        <div className="mt-3 border-t border-slate pt-3">
          <BotaoCadernoErros questao={questao} />
        </div>
      )}
    </div>
  )
}

export default function ResultadoSimulado({ resultado, aoFechar, reaberto = false }) {
  const questoes = resultado.questoes ?? []
  const erradas = questoes.filter((q) => !q.acertou)
  const acertadas = questoes.filter((q) => q.acertou)
  const registro = resultado.registro ?? null

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <div className="py-10 text-center">
        <p className="eyebrow justify-center flex">{reaberto ? 'DETALHE DO SIMULADO' : 'SIMULADO CONCLUÍDO'}</p>
        <p className="mt-3 font-mono text-5xl font-bold text-performance-green">{resultado.nota}%</p>
        <p className="mt-2 text-sm text-muted">
          {resultado.totalAcertos} de {resultado.totalQuestoes} questões corretas
        </p>
        {!reaberto && (
          <p className="mt-1 text-xs text-muted">A classificação de matérias fortes/fracas em Desempenho já foi atualizada.</p>
        )}
        {registro && registro.errosNoCaderno > 0 && (
          <p className="mx-auto mt-4 max-w-md rounded-lg border border-slate-2 px-4 py-3 text-sm text-muted">
            <span className="text-offwhite">
              {registro.errosNoCaderno} {registro.errosNoCaderno === 1 ? 'erro foi' : 'erros foram'} para o caderno de erros.
            </span>{' '}
            {registro.revisoesAgendadas > 0 &&
              `Revisão marcada para ${new Date(`${registro.dataRevisao}T12:00:00`).toLocaleDateString('pt-BR')}.`}
          </p>
        )}
      </div>

      {questoes.length > 0 && (
        <div className="space-y-6">
          {erradas.length > 0 && (
            <div>
              <p className="eyebrow mb-3">QUESTÕES ERRADAS ({erradas.length})</p>
              <div className="space-y-3">
                {erradas.map((q) => (
                  <CardQuestaoResultado key={q.questionId} questao={q} indice={questoes.indexOf(q)} jaNoCaderno={Boolean(registro)} />
                ))}
              </div>
            </div>
          )}

          {acertadas.length > 0 && (
            <div>
              <p className="eyebrow mb-3">QUESTÕES CORRETAS ({acertadas.length})</p>
              <div className="space-y-3">
                {acertadas.map((q) => (
                  <CardQuestaoResultado key={q.questionId} questao={q} indice={questoes.indexOf(q)} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 text-center">
        <button onClick={aoFechar} className="btn-primary">
          Voltar para Simulados
        </button>
      </div>
    </div>
  )
}
