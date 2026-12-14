// Registro automático dos erros de uma sessão de questões: cada questão respondida
// errada vira uma entrada no Caderno de Erros, e o assunto dela ganha uma revisão
// (tipo 'questao') para amanhã, se ainda não houver revisão pendente desse assunto.
// Questões deixadas em branco não contam como erro.
//
// Função pura (sem banco) para ser testável; quem grava é o controller.

export const DIAS_ATE_REVISAO_DO_ERRO = 1

function somarDias(dataISO, dias) {
  const d = new Date(`${dataISO}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/**
 * @param {Array} questoes detalhe por questão (mesmo formato devolvido por responderSimulado)
 *   + syllabusItemId e banca de cada questão
 * @param {Set<string>} itensComRevisaoPendente syllabus_item_id com revisão ainda não concluída
 * @param {string} hojeISO data de hoje (YYYY-MM-DD)
 */
export function planejarRegistroErros(questoes, itensComRevisaoPendente, hojeISO) {
  const dataRevisao = somarDias(hojeISO, DIAS_ATE_REVISAO_DO_ERRO)
  const erradas = questoes.filter((q) => q.respostaDada && !q.acertou)

  const entradasCaderno = erradas.map((q) => ({
    question_attempt_id: q.questionAttemptId ?? null,
    disciplina: q.disciplina ?? 'Sem disciplina',
    assunto: q.assunto ?? null,
    subassunto: q.subassunto ?? null,
    banca: q.banca ?? null,
    questao: q.enunciado ?? null,
    revisao_agendada_em: q.syllabusItemId ? dataRevisao : null,
  }))

  const itensParaRevisar = new Set()
  for (const q of erradas) {
    if (q.syllabusItemId && !itensComRevisaoPendente.has(q.syllabusItemId)) itensParaRevisar.add(q.syllabusItemId)
  }
  const revisoes = [...itensParaRevisar].map((syllabusItemId) => ({
    syllabus_item_id: syllabusItemId,
    tipo: 'questao',
    agendada_para: dataRevisao,
  }))

  return { entradasCaderno, revisoes, dataRevisao }
}
