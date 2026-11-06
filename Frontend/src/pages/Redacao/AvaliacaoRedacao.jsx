import { useEffect, useState } from 'react'
import { redacaoApi } from '../../services/redacaoApi.js'

function escaparRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Cor da marcação por tipo de erro: gramatical em vermelho, coesão/coerência em âmbar.
function corErro(tipo) {
  if (tipo === 'coesao' || tipo === 'coerencia') return 'border-b-2 border-amber bg-amber/10 text-amber'
  return 'border-b-2 border-danger bg-danger/10 text-danger'
}

// Renderiza o texto da redação com os trechos com erro destacados. Para cada erro, acha
// a primeira ocorrência AINDA não marcada do "trecho" (cópia literal vinda da IA) e a
// envolve num <mark> colorido, com o detalhe do erro no title (tooltip) e numa legenda.
function TextoComErros({ texto, erros }) {
  if (!texto) return null
  const validos = (erros ?? []).filter((e) => e?.trecho && texto.includes(e.trecho))
  if (validos.length === 0) {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed text-offwhite">{texto}</p>
  }

  // Marca ocorrências sem sobrepor: percorre o texto achando o próximo trecho de erro.
  const ocorrencias = []
  const usados = {}
  for (let i = 0; i < validos.length; i++) {
    const e = validos[i]
    const desde = usados[e.trecho] ?? 0
    const idx = texto.indexOf(e.trecho, desde)
    if (idx === -1) continue
    usados[e.trecho] = idx + e.trecho.length
    ocorrencias.push({ inicio: idx, fim: idx + e.trecho.length, erro: e, n: i + 1 })
  }
  ocorrencias.sort((a, b) => a.inicio - b.inicio)

  // Remove sobreposições (mantém a que começa antes).
  const limpas = []
  let ultimoFim = -1
  for (const o of ocorrencias) {
    if (o.inicio >= ultimoFim) {
      limpas.push(o)
      ultimoFim = o.fim
    }
  }

  const partes = []
  let cursor = 0
  limpas.forEach((o, i) => {
    if (o.inicio > cursor) partes.push(<span key={`t${i}`}>{texto.slice(cursor, o.inicio)}</span>)
    partes.push(
      <mark
        key={`m${i}`}
        className={`rounded px-0.5 ${corErro(o.erro.tipo)}`}
        title={`${o.erro.explicacao ?? ''}${o.erro.correcao ? ` → ${o.erro.correcao}` : ''}`}
      >
        {texto.slice(o.inicio, o.fim)}
        <sup className="ml-0.5 font-mono text-[9px]">{o.n}</sup>
      </mark>,
    )
    cursor = o.fim
  })
  if (cursor < texto.length) partes.push(<span key="tf">{texto.slice(cursor)}</span>)

  return <p className="whitespace-pre-wrap text-sm leading-relaxed text-offwhite">{partes}</p>
}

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

      {avaliacao.erros_destacados?.length > 0 && (
        <div className="mt-4 border-t border-slate pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-[10px] text-danger">CORREÇÃO NO TEXTO</p>
            <span className="flex items-center gap-1 text-[10px] text-muted">
              <span className="inline-block h-2 w-3 rounded-sm border-b-2 border-danger bg-danger/10" /> gramatical
            </span>
            <span className="flex items-center gap-1 text-[10px] text-muted">
              <span className="inline-block h-2 w-3 rounded-sm border-b-2 border-amber bg-amber/10" /> coesão/coerência
            </span>
          </div>
          <div className="mt-3 rounded-lg border border-slate-2 bg-obsidian/40 p-3">
            <TextoComErros texto={redacao.texto_extraido} erros={avaliacao.erros_destacados} />
          </div>
          <ol className="mt-3 space-y-2">
            {avaliacao.erros_destacados.map((e, i) => (
              <li key={i} className="flex gap-2 text-xs">
                <span className={`mt-0.5 font-mono ${e.tipo === 'coesao' || e.tipo === 'coerencia' ? 'text-amber' : 'text-danger'}`}>
                  {i + 1}.
                </span>
                <span className="text-muted">
                  <span className={e.tipo === 'coesao' || e.tipo === 'coerencia' ? 'text-amber' : 'text-danger'}>
                    “{e.trecho}”
                  </span>{' '}
                  — {e.explicacao}
                  {e.correcao && (
                    <>
                      {' '}
                      <span className="text-performance-green">✓ {e.correcao}</span>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <details className="mt-4 border-t border-slate pt-3">
        <summary className="cursor-pointer text-xs text-electric-cyan hover:underline">Ver texto da redação enviada</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{redacao.texto_extraido}</p>
      </details>
    </div>
  )
}
