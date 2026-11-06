import { useEffect, useState } from 'react'
import { redacaoApi } from '../../services/redacaoApi.js'

export default function AvaliacaoRedacao({ redacao: redacaoInicial, aoFechar }) {
  const [redacao, setRedacao] = useState(redacaoInicial)
  // Se abrir outra redação, troca o estado local.
  useEffect(() => setRedacao(redacaoInicial), [redacaoInicial])

  // Auto-atualização: enquanto a redação está "avaliando" (a correção pode ter
  // estourado o tempo da requisição no Render, mas termina de gravar no banco logo
  // depois), buscamos o resultado a cada 4s — o aluno não precisa mais recarregar a
  // página na mão (era o que o aviso pedia).
  useEffect(() => {
    if (redacao?.status !== 'avaliando') return
    let ativo = true
    const timer = setInterval(async () => {
      try {
        const atualizada = await redacaoApi.obter(redacao.id)
        if (ativo && atualizada?.status !== 'avaliando') {
          setRedacao(atualizada)
          clearInterval(timer)
        }
      } catch {
        // rede instável: mantém o loop, tenta de novo no próximo tick
      }
    }, 4000)
    return () => {
      ativo = false
      clearInterval(timer)
    }
  }, [redacao?.status, redacao?.id])

  const avaliacao = redacao.essay_evaluations?.[0]

  // Sem isso, uma redação com status "erro" (a IA falhou ao avaliar) ou "avaliando"
  // (ainda em processamento) simplesmente não mostrava nada ao clicar — parecia que o
  // conteúdo tinha sumido, quando na verdade nunca existiu avaliação pra essa redação.
  if (!avaliacao) {
    return (
      <div className="card border-slate-2">
        <div className="flex items-center justify-between">
          <p className="eyebrow">AVALIAÇÃO DA REDAÇÃO</p>
          {aoFechar && (
            <button onClick={aoFechar} className="text-xs text-muted hover:text-offwhite">
              Fechar
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-muted">
          {redacao.status === 'erro'
            ? 'A avaliação desta redação falhou (erro da IA ao processar). Envie uma nova redação para tentar de novo.'
            : 'Esta redação ainda está sendo avaliada — buscando o resultado automaticamente, aguarde alguns segundos…'}
        </p>
        <details className="mt-4 border-t border-slate pt-3">
          <summary className="cursor-pointer text-xs text-electric-cyan hover:underline">Ver texto enviado</summary>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{redacao.texto_extraido}</p>
        </details>
      </div>
    )
  }

  return (
    <div className="card border-slate-2">
      <div className="flex items-center justify-between">
        <p className="eyebrow">AVALIAÇÃO DA REDAÇÃO</p>
        {aoFechar && (
          <button onClick={aoFechar} className="text-xs text-muted hover:text-offwhite">
            Fechar
          </button>
        )}
      </div>

      <div className="mt-3 text-center">
        <p className="font-mono text-5xl font-bold text-performance-green">
          {avaliacao.nota_final}
          <span className="text-2xl text-muted">/{avaliacao.nota_maxima}</span>
        </p>
      </div>

      <div className="mt-4 space-y-3 border-t border-slate pt-4">
        {(avaliacao.avaliacao_por_criterio ?? []).map((c) => (
          <div key={c.nome}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-offwhite">{c.nome}</span>
              <span className="font-mono text-xs text-muted">
                {c.nota}/{c.notaMaxima}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-2">
              <div
                className="h-full rounded-full bg-electric-cyan"
                style={{ width: `${(c.nota / c.notaMaxima) * 100}%` }}
              />
            </div>
            {c.comentario && <p className="mt-1 text-xs text-muted">{c.comentario}</p>}
          </div>
        ))}
      </div>

      {avaliacao.pontos_fortes?.length > 0 && (
        <div className="mt-4 rounded-lg border border-performance-green/20 bg-performance-green/5 p-3">
          <p className="font-mono text-[10px] text-performance-green">PONTOS FORTES</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-sm text-offwhite">
            {avaliacao.pontos_fortes.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      {avaliacao.pontos_fracos?.length > 0 && (
        <div className="mt-3 rounded-lg border border-danger/20 bg-danger/5 p-3">
          <p className="font-mono text-[10px] text-danger">PONTOS A MELHORAR</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-sm text-offwhite">
            {avaliacao.pontos_fracos.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      {avaliacao.sugestoes && (
        <div className="mt-3 rounded-lg bg-slate/40 p-3">
          <p className="font-mono text-[10px] text-muted">SUGESTÕES</p>
          <p className="mt-1 text-sm text-muted">{avaliacao.sugestoes}</p>
        </div>
      )}

      <details className="mt-4 border-t border-slate pt-3">
        <summary className="cursor-pointer text-xs text-electric-cyan hover:underline">Ver texto da redação enviada</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{redacao.texto_extraido}</p>
      </details>
    </div>
  )
}
