// Prévia do próximo intervalo SM-2 no cliente, só para MOSTRAR nos botões de avaliação
// (como o Anki faz: "<1d", "6d", "12d"). A conta de verdade continua no backend
// (services/sm2.js); aqui é espelho fiel da mesma fórmula, apenas para feedback visual.
function proximoIntervalo({ easeFactor, repeticoes, qualidade }) {
  if (qualidade < 3) return 1
  const novasRepeticoes = repeticoes + 1
  let ef = easeFactor + (0.1 - (5 - qualidade) * (0.08 + (5 - qualidade) * 0.02))
  ef = Math.max(1.3, ef)
  if (novasRepeticoes === 1) return 1
  if (novasRepeticoes === 2) return 6
  let intervalo = 6
  for (let i = 3; i <= repeticoes; i++) intervalo = Math.round(intervalo * ef)
  return Math.round(intervalo * ef)
}

// Texto curto e amigável do intervalo (ex.: "1 dia", "6 dias", "~2 meses").
export function rotuloIntervalo(flashcard, qualidade) {
  const dias = proximoIntervalo({
    easeFactor: Number(flashcard.ease_factor ?? 2.5),
    repeticoes: flashcard.repeticoes ?? 0,
    qualidade,
  })
  if (dias <= 1) return '1 dia'
  if (dias < 30) return `${dias} dias`
  const meses = Math.round(dias / 30)
  return meses === 1 ? '~1 mês' : `~${meses} meses`
}
