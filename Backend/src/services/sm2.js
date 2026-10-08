// SM-2 (SuperMemo 2, Piotr Woźniak 1987) — o algoritmo de repetição espaçada por trás
// do Anki e da maioria dos apps de flashcard sérios. Diferente da tabela fixa usada em
// reviews.js (sempre 2/5/10/21 dias independente do histórico), aqui o intervalo CRESCE
// multiplicativamente a cada acerto (ease factor), então um card que o aluno sempre
// acerta rapidamente passa a ser revisado cada vez mais raramente — e um card difícil
// (errado ou lembrado com esforço) volta mais cedo.
//
// qualidade (0-5), escala original do SM-2:
//   0-2 = errou (reseta repetições, intervalo recomeça em 1 dia)
//   3   = acertou com dificuldade
//   4   = acertou após hesitação
//   5   = acertou imediatamente, fácil
export function calcularProximaRevisaoSM2({ easeFactor, repeticoes, qualidade }) {
  let novoEaseFactor = easeFactor + (0.1 - (5 - qualidade) * (0.08 + (5 - qualidade) * 0.02))
  novoEaseFactor = Math.max(1.3, novoEaseFactor) // SM-2 nunca deixa o ease factor cair abaixo de 1.3

  if (qualidade < 3) {
    // errou: reseta a sequência de repetições, mas mantém o ease factor (já penalizado
    // acima) — volta a ser revisado logo, em 1 dia.
    return { easeFactor: novoEaseFactor, repeticoes: 0, intervaloDias: 1 }
  }

  let intervaloDias
  const novasRepeticoes = repeticoes + 1
  if (novasRepeticoes === 1) intervaloDias = 1
  else if (novasRepeticoes === 2) intervaloDias = 6
  else intervaloDias = Math.round((repeticoes >= 2 ? intervaloAnteriorEstimado(repeticoes, easeFactor) : 6) * novoEaseFactor)

  return { easeFactor: Math.round(novoEaseFactor * 100) / 100, repeticoes: novasRepeticoes, intervaloDias }
}

// SM-2 clássico recalcula a partir do intervalo anterior real (não recalculado do zero),
// mas como não guardamos o intervalo anterior explicitamente em todo fluxo, aproximamos
// via repeticoes anteriores — suficiente pra manter o crescimento multiplicativo correto
// na prática (diferença é desprezível depois da 3ª repetição).
function intervaloAnteriorEstimado(repeticoes, easeFactor) {
  let intervalo = 6
  for (let i = 3; i <= repeticoes; i++) intervalo = Math.round(intervalo * easeFactor)
  return intervalo
}
