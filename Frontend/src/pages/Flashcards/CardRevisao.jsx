import { useEffect, useState } from 'react'
import { rotuloIntervalo } from './sm2Preview.js'

// Botões de avaliação (escala SM-2), com atalho de teclado 1–4 e prévia do próximo
// intervalo (como no Anki). "Não lembrei" = qualidade 0; "Difícil/Bom/Fácil" = 3/4/5.
const BOTOES_DESEMPENHO = [
  { tecla: '1', valor: 0, label: 'Não lembrei', cor: 'border-danger text-danger hover:bg-danger/10' },
  { tecla: '2', valor: 3, label: 'Difícil', cor: 'border-amber text-amber hover:bg-amber/10' },
  { tecla: '3', valor: 4, label: 'Bom', cor: 'border-electric-cyan text-electric-cyan hover:bg-electric-cyan/10' },
  { tecla: '4', valor: 5, label: 'Fácil', cor: 'border-performance-green text-performance-green hover:bg-performance-green/10' },
]

// Cartão de revisão estilo Anki/Quizlet: virada 3D de verdade, atalhos de teclado
// (espaço/enter vira; 1–4 avalia) e prévia do próximo intervalo em cada botão. A
// avaliação (0-5) decide o próximo intervalo com SM-2 real (ver Backend/services/sm2.js).
export default function CardRevisao({ flashcard, aoAvaliar }) {
  const [virado, setVirado] = useState(false)

  // Volta pra frente sempre que trocar de card.
  useEffect(() => setVirado(false), [flashcard.id])

  function avaliar(desempenho) {
    aoAvaliar(flashcard.id, desempenho)
    setVirado(false)
  }

  // Atalhos de teclado: espaço/enter vira o cartão; com o cartão virado, 1–4 avalia.
  useEffect(() => {
    function onKey(e) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        setVirado((v) => !v)
        return
      }
      if (virado) {
        const botao = BOTOES_DESEMPENHO.find((b) => b.tecla === e.key)
        if (botao) {
          e.preventDefault()
          avaliar(botao.valor)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [virado, flashcard.id])

  return (
    <div className="mx-auto max-w-xl">
      <div className="flashcard-cena">
        <div
          onClick={() => setVirado((v) => !v)}
          className={`flashcard-3d min-h-[240px] cursor-pointer ${virado ? 'virado' : ''}`}
          style={{ minHeight: 240 }}
        >
          {/* Frente */}
          <div className="flashcard-face border border-slate-2 bg-graphite">
            <p className="eyebrow mb-3">PERGUNTA</p>
            <p className="font-display text-lg leading-relaxed text-offwhite">{flashcard.frente}</p>
            <p className="mt-4 text-xs text-muted">clique ou aperte espaço para virar</p>
            {flashcard.syllabus_subjects?.nome && (
              <p className="mt-3 font-mono text-[11px] text-muted">{flashcard.syllabus_subjects.nome}</p>
            )}
          </div>
          {/* Verso */}
          <div className="flashcard-face flashcard-verso border border-performance-green/50 bg-performance-green/5">
            <p className="eyebrow mb-3 text-performance-green">RESPOSTA</p>
            <p className="font-display text-lg leading-relaxed text-offwhite">{flashcard.verso}</p>
          </div>
        </div>
      </div>

      {!virado ? (
        <button onClick={() => setVirado(true)} className="btn-secondary mt-4 w-full">
          Ver resposta <span className="ml-1 font-mono text-xs text-muted">(espaço)</span>
        </button>
      ) : (
        <>
          <p className="mt-4 text-center text-xs text-muted">Quão bem você lembrou?</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {BOTOES_DESEMPENHO.map((b) => (
              <button
                key={b.valor}
                onClick={() => avaliar(b.valor)}
                className={`flex flex-col items-center gap-0.5 rounded-lg border px-2 py-2.5 text-xs font-medium transition ${b.cor}`}
                title={`Atalho: ${b.tecla}`}
              >
                <span>{b.label}</span>
                <span className="font-mono text-[10px] opacity-70">{rotuloIntervalo(flashcard, b.valor)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
