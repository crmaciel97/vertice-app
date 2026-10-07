import { supabaseAdmin } from '../config/supabaseClient.js'

// Item 5 do prompt de correção: depois de cada simulado, classifica cada assunto como
// forte/fraco/atenção com base na taxa de acerto nos ÚLTIMOS 3 simulados que tocaram
// naquele assunto (via mock_exam_questions -> questions.syllabus_item_id).
//
//   taxa_acerto_assunto = acertos / tentativas (últimos 3 simulados daquele assunto)
//   forte   -> taxa >= 80% E pelo menos 2 simulados recentes
//   fraco   -> taxa < 60%
//   atenção -> entre 60% e 80%, ou dado insuficiente (<2 simulados)
//
// A classificação é gravada em syllabus_items.classificacao_desempenho e usada pelo
// Motor Vértice como fator extra de prioridade.
export async function recalcularClassificacaoDesempenho(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return { atualizados: 0 }

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('id, syllabus_items(id)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  const itemIds = (materias ?? []).flatMap((m) => (m.syllabus_items ?? []).map((i) => i.id))
  if (itemIds.length === 0) return { atualizados: 0 }

  const { data: questoes } = await supabaseAdmin
    .from('questions')
    .select('id, syllabus_item_id')
    .in('syllabus_item_id', itemIds)

  const questaoIds = (questoes ?? []).map((q) => q.id)
  if (questaoIds.length === 0) return { atualizados: 0 }

  const itemPorQuestao = Object.fromEntries((questoes ?? []).map((q) => [q.id, q.syllabus_item_id]))

  // busca as respostas de simulados (mock_exam_questions -> question) dos últimos 3
  // simulados do usuário que tocaram em cada questão, com o resultado (mock_results
  // guarda só o total; usamos question_attempts para granularidade por questão).
  const { data: tentativas } = await supabaseAdmin
    .from('question_attempts')
    .select('question_id, acertou, criado_em')
    .eq('user_id', userId)
    .in('question_id', questaoIds)
    .order('criado_em', { ascending: false })

  const tentativasPorItem = {}
  for (const t of tentativas ?? []) {
    const itemId = itemPorQuestao[t.question_id]
    if (!itemId) continue
    if (!tentativasPorItem[itemId]) tentativasPorItem[itemId] = []
    tentativasPorItem[itemId].push(t)
  }

  let atualizados = 0
  for (const itemId of itemIds) {
    const historico = (tentativasPorItem[itemId] ?? []).slice(0, 3)
    if (historico.length === 0) continue // sem dado — não sobrescreve classificação anterior

    const acertos = historico.filter((t) => t.acertou).length
    const taxa = acertos / historico.length

    let classificacao
    if (taxa >= 0.8 && historico.length >= 2) classificacao = 'forte'
    else if (taxa < 0.6) classificacao = 'fraco'
    else classificacao = 'atencao'

    await supabaseAdmin.from('syllabus_items').update({ classificacao_desempenho: classificacao }).eq('id', itemId)
    atualizados += 1
  }

  return { atualizados }
}
