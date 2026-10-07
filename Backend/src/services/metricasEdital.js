import { supabaseAdmin } from '../config/supabaseClient.js'

// Fórmulas (item 1 do prompt de correção, adaptadas ao checklist manual real de 3
// caixas — Teoria/Questões/Revisão — que é o que a tela Edital de fato grava):
//   cobertura_disciplina = soma das caixas marcadas / (total de itens × 3) * 100
//   dominio_disciplina   = média( acertos/tentativas ) dos itens com tentativas > 0
//
// Importante: cobertura usada a NÃO depender do campo genérico "estado" (que a UI de
// checklist nunca atualiza) — usar teoria_feita/questoes_feitas/revisao_feita é a
// única forma de bater com o que o usuário realmente marca na tela.
//
// Se tentativas == 0 para todos os itens de uma disciplina, dominio_disciplina é null
// (estado vazio legítimo: falta dado real de questões, não falta lógica).
export async function calcularMetricasEdital(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return { disciplinas: [], geral: { cobertura: 0, dominio: null } }

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('id, nome, syllabus_items(id, teoria_feita, questoes_feitas, revisao_feita)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)
    .order('ordem', { ascending: true })

  const todosItemIds = (materias ?? []).flatMap((m) => (m.syllabus_items ?? []).map((i) => i.id))

  // acertos/tentativas por item, a partir de question_attempts vinculadas via questions.syllabus_item_id
  let tentativasPorItem = {}
  if (todosItemIds.length > 0) {
    const { data: questoes } = await supabaseAdmin
      .from('questions')
      .select('id, syllabus_item_id')
      .in('syllabus_item_id', todosItemIds)

    const itemPorQuestao = Object.fromEntries((questoes ?? []).map((q) => [q.id, q.syllabus_item_id]))
    const questaoIds = (questoes ?? []).map((q) => q.id)

    if (questaoIds.length > 0) {
      const { data: tentativas } = await supabaseAdmin
        .from('question_attempts')
        .select('question_id, acertou')
        .eq('user_id', userId)
        .in('question_id', questaoIds)

      for (const t of tentativas ?? []) {
        const itemId = itemPorQuestao[t.question_id]
        if (!itemId) continue
        if (!tentativasPorItem[itemId]) tentativasPorItem[itemId] = { tentativas: 0, acertos: 0 }
        tentativasPorItem[itemId].tentativas += 1
        if (t.acertou) tentativasPorItem[itemId].acertos += 1
      }
    }
  }

  function metricasDeItens(itens) {
    const total = itens.length
    if (total === 0) return { cobertura: 0, dominio: null, totalItens: 0 }

    const pontosPossiveis = total * 3
    const pontosFeitos = itens.reduce(
      (soma, i) => soma + (i.teoria_feita ? 1 : 0) + (i.questoes_feitas ? 1 : 0) + (i.revisao_feita ? 1 : 0),
      0,
    )
    const cobertura = Math.round((pontosFeitos / pontosPossiveis) * 100)

    const itensComTentativas = itens.filter((i) => tentativasPorItem[i.id]?.tentativas > 0)
    const dominio =
      itensComTentativas.length > 0
        ? Math.round(
            (itensComTentativas.reduce((soma, i) => {
              const { acertos, tentativas } = tentativasPorItem[i.id]
              return soma + acertos / tentativas
            }, 0) /
              itensComTentativas.length) *
              100,
          )
        : null

    return { cobertura, dominio, totalItens: total }
  }

  const disciplinas = (materias ?? []).map((m) => ({
    id: m.id,
    nome: m.nome,
    ...metricasDeItens(m.syllabus_items ?? []),
  }))

  const todosItens = (materias ?? []).flatMap((m) => m.syllabus_items ?? [])
  const geral = metricasDeItens(todosItens)

  return { disciplinas, geral }
}
