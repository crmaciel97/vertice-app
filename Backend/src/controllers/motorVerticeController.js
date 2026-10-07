import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularPriorizacao, calcularProjecaoConclusao, calcularVerticeScore } from '../services/motorVertice.js'

const MS_POR_DIA = 1000 * 60 * 60 * 24

// Busca o edital completo (matérias + itens) e enriquece cada item com dados de
// revisões atrasadas e dificuldade média das sessões — os dois fatores do Motor Vértice
// que não vivem direto em syllabus_items.
async function buscarEditalEnriquecido(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return []

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('*, syllabus_items(*)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  const itemIds = (materias ?? []).flatMap((m) => (m.syllabus_items ?? []).map((i) => i.id))
  if (itemIds.length === 0) return materias ?? []

  const hoje = new Date().toISOString().slice(0, 10)
  const { data: revisoesAtrasadas } = await supabaseAdmin
    .from('reviews')
    .select('syllabus_item_id')
    .eq('user_id', userId)
    .eq('concluida', false)
    .lt('agendada_para', hoje)
    .in('syllabus_item_id', itemIds)

  const { data: sessoes } = await supabaseAdmin
    .from('study_sessions')
    .select('syllabus_item_id, dificuldade_percebida')
    .eq('user_id', userId)
    .not('dificuldade_percebida', 'is', null)
    .in('syllabus_item_id', itemIds)

  const contagemAtrasadas = {}
  for (const r of revisoesAtrasadas ?? []) {
    contagemAtrasadas[r.syllabus_item_id] = (contagemAtrasadas[r.syllabus_item_id] ?? 0) + 1
  }

  const dificuldadesPorItem = {}
  for (const s of sessoes ?? []) {
    if (!dificuldadesPorItem[s.syllabus_item_id]) dificuldadesPorItem[s.syllabus_item_id] = []
    dificuldadesPorItem[s.syllabus_item_id].push(s.dificuldade_percebida)
  }

  return (materias ?? []).map((m) => ({
    ...m,
    syllabus_items: (m.syllabus_items ?? []).map((item) => ({
      ...item,
      revisoes_atrasadas: contagemAtrasadas[item.id] ?? 0,
      dificuldade_media: dificuldadesPorItem[item.id]
        ? dificuldadesPorItem[item.id].reduce((a, b) => a + b, 0) / dificuldadesPorItem[item.id].length
        : null,
    })),
  }))
}

// GET /motor-vertice/priorizacao?targetExamId=...&limite=5
// Devolve os N assuntos de maior prioridade agora, cada um com o score e os motivos —
// é o que alimenta o card "Próxima sessão" da tela Hoje e a lista completa se pedida.
export async function obterPriorizacao(req, res) {
  const { targetExamId, limite } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: concurso } = await supabaseAdmin
    .from('target_exams')
    .select('data_prova')
    .eq('id', targetExamId)
    .eq('user_id', req.usuario.id)
    .maybeSingle()

  const materias = await buscarEditalEnriquecido(req.usuario.id, targetExamId)
  const priorizados = calcularPriorizacao(materias, concurso?.data_prova ?? null)

  const limiteNum = limite ? Number(limite) : priorizados.length
  res.json(priorizados.slice(0, limiteNum))
}

// GET /motor-vertice/projecao?targetExamId=...
export async function obterProjecao(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const materias = await buscarEditalEnriquecido(req.usuario.id, targetExamId)
  const todosItens = materias.flatMap((m) => m.syllabus_items ?? [])

  if (todosItens.length === 0) {
    return res.json({ editalVazio: true })
  }

  const itensRestantes = todosItens.filter((i) => !(i.teoria_feita && i.questoes_feitas && i.revisao_feita)).length

  const ha30Dias = new Date(Date.now() - 30 * MS_POR_DIA).toISOString()
  const itensConsolidadosUltimos30Dias = todosItens.filter(
    (i) => i.teoria_feita && i.questoes_feitas && i.revisao_feita && i.atualizado_em >= ha30Dias,
  ).length

  const projecao = calcularProjecaoConclusao({ itensRestantes, itensConsolidadosUltimos30Dias })
  res.json(projecao)
}

// GET /motor-vertice/score?targetExamId=...
export async function obterVerticeScore(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const materias = await buscarEditalEnriquecido(req.usuario.id, targetExamId)
  const todosItens = materias.flatMap((m) => m.syllabus_items ?? [])

  const coberturaPercentual =
    todosItens.length > 0
      ? Math.round(
          (todosItens.reduce((s, i) => s + (i.teoria_feita ? 1 : 0) + (i.questoes_feitas ? 1 : 0) + (i.revisao_feita ? 1 : 0), 0) /
            (todosItens.length * 3)) *
            100,
        )
      : 0

  const dominioMedioPercentual =
    todosItens.length > 0 ? todosItens.reduce((s, i) => s + (i.dominio_estimado ?? 0), 0) / todosItens.length : 0

  const ha30Dias = new Date(Date.now() - 30 * MS_POR_DIA).toISOString()
  const { data: sessoesRecentes } = await supabaseAdmin
    .from('study_sessions')
    .select('iniciado_em')
    .eq('user_id', req.usuario.id)
    .gte('iniciado_em', ha30Dias)

  const diasComSessaoUltimos30 = new Set((sessoesRecentes ?? []).map((s) => s.iniciado_em.slice(0, 10))).size

  const { data: simulados } = await supabaseAdmin
    .from('mock_exams')
    .select('mock_results(nota)')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)

  const notas = (simulados ?? []).flatMap((s) => s.mock_results?.map((r) => r.nota) ?? [])
  const mediaSimulados = notas.length > 0 ? notas.reduce((a, b) => a + b, 0) / notas.length : 0

  const resultado = calcularVerticeScore({ coberturaPercentual, dominioMedioPercentual, diasComSessaoUltimos30, mediaSimulados })
  res.json(resultado)
}
