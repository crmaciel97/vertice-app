import { useState, useEffect } from 'react'
import { simuladosIaApi } from '../../services/simuladosIaApi.js'

const LETRAS = ['a', 'b', 'c', 'd', 'e']

function formatarTempo(segundos) {
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function ExecutarSimulado({ simulado, questoes, concursoId, aoFinalizar }) {
  const [indiceAtual, setIndiceAtual] = useState(0)
  const [respostas, setRespostas] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [inicio] = useState(() => Date.now())
  const [segundos, setSegundos] = useState(0)

  // Cronômetro total do simulado (crescente) — visível no topo, registrado no fim.
  useEffect(() => {
    const t = setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 1000)
    return () => clearInterval(t)
  }, [inicio])

  const questaoAtual = questoes[indiceAtual]

  function selecionar(letra) {
    setRespostas((prev) => ({ ...prev, [questaoAtual.id]: letra }))
  }

  async function finalizar() {
    setEnviando(true)
    const tempoTotal = Math.round((Date.now() - inicio) / 1000)
    const payload = questoes.map((q) => ({
      questionId: q.id,
      respostaDada: respostas[q.id] ?? null,
      tempoGastoSegundos: Math.round(tempoTotal / questoes.length),
    }))
    const resultado = await simuladosIaApi.responder(simulado.id, payload, concursoId, tempoTotal)
    aoFinalizar(resultado)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <p className="eyebrow">
          QUESTÃO {indiceAtual + 1} DE {questoes.length}
        </p>
        <span className="flex items-center gap-1.5 rounded-full border border-slate-2 bg-obsidian/60 px-2.5 py-1 font-mono text-xs text-electric-cyan">
          ⏱ {formatarTempo(segundos)}
        </span>
      </div>

      <div className="card mt-4 border-slate-2">
        <p className="text-sm leading-relaxed">{questaoAtual.enunciado}</p>

        <div className="mt-5 space-y-2">
          {(questaoAtual.alternativas ?? []).map((alt, i) => {
            const letra = LETRAS[i]
            const selecionada = respostas[questaoAtual.id] === letra
            return (
              <button
                key={letra}
                onClick={() => selecionar(letra)}
                className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${
                  selecionada ? 'border-performance-green bg-performance-green/5' : 'border-slate-2 hover:border-slate-2'
                }`}
              >
                <span className="font-mono text-muted">{letra})</span>
                <span>{alt}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button
          onClick={() => setIndiceAtual((i) => Math.max(0, i - 1))}
          disabled={indiceAtual === 0}
          className="text-sm text-muted hover:text-offwhite disabled:opacity-40"
        >
          ← Anterior
        </button>

        {indiceAtual < questoes.length - 1 ? (
          <button onClick={() => setIndiceAtual((i) => i + 1)} className="btn-secondary">
            Próxima →
          </button>
        ) : (
          <button onClick={finalizar} disabled={enviando} className="btn-primary disabled:opacity-60">
            {enviando ? 'Corrigindo...' : 'Finalizar simulado'}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {questoes.map((q, i) => (
          <button
            key={q.id}
            onClick={() => setIndiceAtual(i)}
            className={`h-7 w-7 rounded text-xs font-mono transition ${
              i === indiceAtual
                ? 'bg-performance-green text-obsidian'
                : respostas[q.id]
                  ? 'bg-slate-2 text-offwhite'
                  : 'bg-slate text-muted'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
