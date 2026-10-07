import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularMetricasEdital } from './metricasEdital.js'

const DIAS_ASSUNTO_PARADO = 21 // ~3 semanas sem tocar no assunto (checkbox ou sessão de estudo)

// Cruza cobertura (metricasEdital) com a classificação forte/fraco/atenção
// (syllabus_items.classificacao_desempenho, gravada por recalcularClassificacaoDesempenho)
// pra apontar matérias que precisam de mais tempo: baixa cobertura OU maioria de itens
// classificados como "fraco" nos últimos simulados.
export async function materiasParaPriorizar(userId, targetExamId) {
  const metricas = await calcularMetricasEdital(userId, targetExamId)
  if (metricas.disciplinas.length === 0) return []

  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()
  if (!syllabus) return []

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('id, nome, syllabus_items(classificacao_desempenho)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  const classificacaoPorMateria = Object.fromEntries(
    (materias ?? []).map((m) => {
      const itens = m.syllabus_items ?? []
      const fracos = itens.filter((i) => i.classificacao_desempenho === 'fraco').length
      return [m.id, { fracos, total: itens.length }]
    }),
  )

  return metricas.disciplinas
    .map((d) => {
      const classificacao = classificacaoPorMateria[d.id] ?? { fracos: 0, total: 0 }
      const percentualFraco = classificacao.total > 0 ? Math.round((classificacao.fracos / classificacao.total) * 100) : 0
      let motivo = null
      if (d.cobertura < 30) motivo = 'cobertura_baixa'
      else if (percentualFraco >= 40) motivo = 'desempenho_fraco'
      else if (d.dominio !== null && d.dominio < 50) motivo = 'dominio_baixo'

      return { disciplina: d.nome, cobertura: d.cobertura, dominio: d.dominio, percentualFraco, motivo }
    })
    .filter((d) => d.motivo)
    .sort((a, b) => a.cobertura - b.cobertura)
}

// Assuntos que já foram tocados (têm atualizado_em, ou seja, não são "nao_iniciado" puro)
// mas estão há muito tempo sem revisão/estudo — atualizado_em é tocado tanto pelo
// checklist manual quanto por sessões de estudo finalizadas (ver studySessionsController).
export async function assuntosParados(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()
  if (!syllabus) return []

  const limite = new Date(Date.now() - DIAS_ASSUNTO_PARADO * 24 * 60 * 60 * 1000).toISOString()

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('nome, syllabus_items(assunto, subassunto, atualizado_em, teoria_feita)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  const parados = []
  for (const m of materias ?? []) {
    for (const item of m.syllabus_items ?? []) {
      if (!item.teoria_feita) continue // nunca estudado ainda não é "parado", é "não iniciado"
      if (item.atualizado_em && item.atualizado_em < limite) {
        const dias = Math.floor((Date.now() - new Date(item.atualizado_em).getTime()) / (24 * 60 * 60 * 1000))
        parados.push({ disciplina: m.nome, assunto: item.assunto, subassunto: item.subassunto, diasSemTocar: dias })
      }
    }
  }

  return parados.sort((a, b) => b.diasSemTocar - a.diasSemTocar).slice(0, 10)
}
