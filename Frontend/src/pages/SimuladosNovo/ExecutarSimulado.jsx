import { useState, useEffect } from 'react'
import { simuladosIaApi } from '../../services/simuladosIaApi.js'
import Icone from '../../components/Icone.jsx'

const LETRAS = ['a', 'b', 'c', 'd', 'e']

function formatarTempo(segundos) {
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Estilo de cada alternativa conforme o estado (marcada, conferida certa/errada).
function estiloAlternativa({ selecionada, conferencia, letra }) {
  if (conferencia) {
    if (letra === conferencia.respostaCorreta) return 'border-performance-green bg-performance-green/10'
    if (selecionada) return 'border-danger bg-danger/10'
    return 'border-slate opacity-70'
  }
  return selecionada ? 'border-performance-green bg-performance-green/5' : 'border-slate-2 hover:border-muted/50'
}

/**
 * Sessão de questões. correcao = 'imediata' confere cada questão na hora (e, no fim,
 * os erros vão sozinhos ao Caderno de Erros com revisão agendada); 'final' corrige
 * tudo só ao finalizar, como no dia da prova.
 */
export default function ExecutarSimulado({ simulado, questoes, concursoId, correcao = 'final', aoFinalizar }) {
  const imediata = correcao === 'imediata'
  const [indiceAtual, setIndiceAtual] = useState(0)
  const [respostas, setRespostas] = useState({})
  const [conferencias, setConferencias] = useState({}) // questionId -> { acertou, respostaCorreta, justificativa }
  const [conferindo, setConferindo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [inicio] = useState(() => Date.now())
  const [segundos, setSegundos] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 1000)
    return () => clearInterval(t)
  }, [inicio])

  const questaoAtual = questoes[indiceAtual]
  const conferencia = conferencias[questaoAtual.id]
  const respostaAtual = respostas[questaoAtual.id]
  const ultima = indiceAtual === questoes.length - 1
  const acertosAteAqui = Object.values(conferencias).filter((c) => c.acertou).length

  function selecionar(letra) {
    if (conferencia) return // depois de conferida, a resposta fica travada
    setRespostas((prev) => ({ ...prev, [questaoAtual.id]: letra }))
  }

  async function conferir() {
    setErro('')
    setConferindo(true)
    try {
      const r = await simuladosIaApi.conferir(simulado.id, questaoAtual.id, respostaAtual)
      setConferencias((prev) => ({ ...prev, [questaoAtual.id]: r }))
    } catch (e) {
      setErro(e.message)
    } finally {
      setConferindo(false)
    }
  }

  async function finalizar() {
    setErro('')
    setEnviando(true)
    try {
      const tempoTotal = Math.round((Date.now() - inicio) / 1000)
      const payload = questoes.map((q) => ({
        questionId: q.id,
        respostaDada: respostas[q.id] ?? null,
        tempoGastoSegundos: Math.round(tempoTotal / questoes.length),
      }))
      const resultado = await simuladosIaApi.responder(simulado.id, payload, concursoId, tempoTotal, imediata)
      aoFinalizar(resultado)
    } catch (e) {
      setErro(`${e.message} Suas respostas continuam aqui; tente finalizar de novo.`)
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">
          Questão <span className="num">{indiceAtual + 1}</span> de <span className="num">{questoes.length}</span>
        </p>
        <div className="flex items-center gap-2 font-mono text-xs text-muted">
          {imediata && (
            <span className="num rounded-md border border-slate-2 px-2 py-1">
              {acertosAteAqui}/{Object.keys(conferencias).length} certas
            </span>
          )}
          <span className="num flex items-center gap-1 rounded-md border border-slate-2 px-2 py-1">
            <Icone nome="relogio" className="h-3.5 w-3.5" />
            {formatarTempo(segundos)}
          </span>
        </div>
      </div>

      <div className="barra-progresso mt-3" aria-hidden="true">
        <span style={{ width: `${((indiceAtual + 1) / questoes.length) * 100}%` }} />
      </div>

      <div className="card mt-4">
        {questaoAtual.origem === 'ia_gerada' ? (
          <span className="badge-dado mb-3">Gerada por IA · treino</span>
        ) : questaoAtual.prova_origem ? (
          <span className="badge-neutro mb-3">{questaoAtual.prova_origem}</span>
        ) : null}
        <p className="leading-relaxed">{questaoAtual.enunciado}</p>

        <div className="mt-5 space-y-2" role="radiogroup" aria-label="Alternativas">
          {(questaoAtual.alternativas ?? []).map((alt, i) => {
            const letra = LETRAS[i]
            const selecionada = respostaAtual === letra
            return (
              <button
                key={letra}
                type="button"
                role="radio"
                aria-checked={selecionada}
                disabled={Boolean(conferencia)}
                onClick={() => selecionar(letra)}
                className={`flex min-h-[44px] w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-default ${estiloAlternativa(
                  { selecionada, conferencia, letra },
                )}`}
              >
                <span className="font-mono text-muted">{letra})</span>
                <span className="flex-1">{alt}</span>
                {conferencia && letra === conferencia.respostaCorreta && (
                  <Icone nome="check" className="h-4 w-4 shrink-0 text-performance-green" />
                )}
              </button>
            )
          })}
        </div>

        {/* Retorno imediato: anunciado ao leitor de tela. */}
        <div aria-live="polite">
          {conferencia && (
            <div
              className={`mt-5 rounded-lg border p-4 ${
                conferencia.acertou ? 'border-performance-green/40 bg-performance-green/5' : 'border-danger/40 bg-danger/5'
              }`}
            >
              <p className={`font-display font-semibold ${conferencia.acertou ? 'text-performance-green' : 'text-danger'}`}>
                {conferencia.acertou ? 'Certa.' : `Errada. A correta é a ${conferencia.respostaCorreta}).`}
              </p>
              {conferencia.justificativa && (
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{conferencia.justificativa}</p>
              )}
              {!conferencia.acertou && (
                <p className="mt-2 text-xs text-muted">Ao finalizar, esta questão vai para o caderno de erros com revisão amanhã.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {erro && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {erro}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndiceAtual((i) => Math.max(0, i - 1))}
          disabled={indiceAtual === 0}
          className="btn-ghost"
        >
          Anterior
        </button>

        {imediata && !conferencia ? (
          <button type="button" onClick={conferir} disabled={!respostaAtual || conferindo} className="btn-primary">
            {conferindo ? 'Conferindo...' : 'Conferir resposta'}
          </button>
        ) : ultima ? (
          <button type="button" onClick={finalizar} disabled={enviando} className="btn-primary">
            {enviando ? 'Salvando...' : 'Finalizar'}
          </button>
        ) : (
          <button type="button" onClick={() => setIndiceAtual((i) => i + 1)} className={imediata ? 'btn-primary' : 'btn-secondary'}>
            Próxima
            <Icone nome="seta" className="h-4 w-4" />
          </button>
        )}
      </div>

      {imediata && !conferencia && !ultima && (
        <div className="mt-2 text-right">
          <button type="button" onClick={() => setIndiceAtual((i) => i + 1)} className="text-xs text-muted hover:text-offwhite">
            Pular esta questão
          </button>
        </div>
      )}
      {imediata && !conferencia && ultima && (
        <div className="mt-2 text-right">
          <button type="button" onClick={finalizar} disabled={enviando} className="text-xs text-muted hover:text-offwhite">
            Finalizar sem conferir esta
          </button>
        </div>
      )}

      <nav aria-label="Ir para questão" className="mt-6 flex flex-wrap gap-1.5">
        {questoes.map((q, i) => {
          const c = conferencias[q.id]
          let cor = respostas[q.id] ? 'bg-slate-2 text-offwhite' : 'bg-slate text-muted'
          if (c) cor = c.acertou ? 'bg-performance-green/20 text-performance-green' : 'bg-danger/20 text-danger'
          if (i === indiceAtual) cor = 'bg-offwhite text-obsidian'
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setIndiceAtual(i)}
              aria-label={`Questão ${i + 1}`}
              aria-current={i === indiceAtual ? 'step' : undefined}
              className={`num h-8 w-8 rounded font-mono text-xs transition-colors ${cor}`}
            >
              {i + 1}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
