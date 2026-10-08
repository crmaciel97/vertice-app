import { useState } from 'react'

const BOTOES_DESEMPENHO = [
  { valor: 0, label: 'Não lembrei', cor: 'border-danger text-danger hover:bg-danger/10' },
  { valor: 3, label: 'Difícil', cor: 'border-amber text-amber hover:bg-amber/10' },
  { valor: 4, label: 'Bom', cor: 'border-electric-cyan text-electric-cyan hover:bg-electric-cyan/10' },
  { valor: 5, label: 'Fácil', cor: 'border-performance-green text-performance-green hover:bg-performance-green/10' },
]

// Cartão de revisão estilo Anki: mostra a frente, aluno tenta lembrar, clica pra virar
// e ver o verso, depois avalia o quão bem lembrou (0-5, escala SM-2 real — ver
// Backend/src/services/sm2.js). A avaliação decide o próximo intervalo de verdade,
// não uma tabela fixa.
export default function CardRevisao({ flashcard, aoAvaliar }) {
  const [virado, setVirado] = useState(false)

  function avaliar(desempenho) {
    aoAvaliar(flashcard.id, desempenho)
    setVirado(false)
  }

  return (
    <div className="mx-auto max-w-xl">
      <div
        onClick={() => setVirado((v) => !v)}
        className={`card flex min-h-[220px] cursor-pointer flex-col items-center justify-center p-8 text-center transition ${
          virado ? 'border-performance-green/50 bg-performance-green/5' : 'border-slate-2 hover:border-electric-cyan/40'
        }`}
      >
        <p className={`eyebrow mb-3 ${virado ? 'text-performance-green' : ''}`}>{virado ? 'RESPOSTA' : 'PERGUNTA'}</p>
        <p className="font-display text-lg leading-relaxed text-offwhite">{virado ? flashcard.verso : flashcard.frente}</p>
        {!virado && <p className="mt-4 text-xs text-muted">clique no cartão para ver a resposta</p>}
        {flashcard.syllabus_subjects?.nome && (
          <p className="mt-4 font-mono text-[11px] text-muted">{flashcard.syllabus_subjects.nome}</p>
        )}
      </div>

      {!virado && (
        <button onClick={() => setVirado(true)} className="btn-secondary mt-4 w-full">
          Ver resposta
        </button>
      )}

      {virado && (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {BOTOES_DESEMPENHO.map((b) => (
            <button
              key={b.valor}
              onClick={() => avaliar(b.valor)}
              className={`rounded-lg border px-2 py-2.5 text-xs font-medium transition ${b.cor}`}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
