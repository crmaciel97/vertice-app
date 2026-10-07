import { useState } from 'react'
import { simuladosIaApi } from '../../services/simuladosIaApi.js'

const LETRAS = ['a', 'b', 'c', 'd', 'e']

export default function ExecutarSimulado({ simulado, questoes, concursoId, aoFinalizar }) {
  const [indiceAtual, setIndiceAtual] = useState(0)
  const [respostas, setRespostas] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [inicioQuestao] = useState(() => Date.now())

  const questaoAtual = questoes[indiceAtual]

  function selecionar(letra) {
    setRespostas((prev) => ({ ...prev, [questaoAtual.id]: letra }))
  }

  async function finalizar() {
    setEnviando(true)
    const payload = questoes.map((q) => ({
      questionId: q.id,
      respostaDada: respostas[q.id] ?? null,
      tempoGastoSegundos: Math.round((Date.now() - inicioQuestao) / 1000 / questoes.length),
    }))
    const resultado = await simuladosIaApi.responder(simulado.id, payload, concursoId)
    aoFinalizar(resultado)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <p className="eyebrow">
          QUESTÃO {indiceAtual + 1} DE {questoes.length}
        </p>
        <span className="font-mono text-xs text-muted">
          {questaoAtual.dificuldade ?? ''} · {questaoAtual.banca ?? ''}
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
