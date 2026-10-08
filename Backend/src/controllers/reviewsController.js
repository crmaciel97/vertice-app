import { supabaseAdmin } from '../config/supabaseClient.js'
import { primeiroIntervaloRevisao } from '../services/modelosEstudo.js'
import { calcularProximaRevisaoSM2 } from '../services/sm2.js'
import { creditarRevisaoConcluida } from '../services/vPoints.js'

// Enriquece cada revisão com o CONTEÚDO real da última vez que o assunto foi
// estudado (anotação, ponto de parada, dificuldade percebida) — antes a tela só
// mostrava o rótulo do assunto, sem nenhum contexto do que de fato foi visto, o que
// torna "marcar como revisado" um ato vazio sem nada pra realmente revisar.
async function enriquecerComUltimaSessao(userId, revisoes) {
  const itemIds = [...new Set(revisoes.map((r) => r.syllabus_item_id).filter(Boolean))]
  if (itemIds.length === 0) return revisoes

  const { data: sessoes } = await supabaseAdmin
    .from('study_sessions')
    .select('syllabus_item_id, anotacao, ponto_de_parada, dificuldade_percebida, finalizado_em')
    .eq('user_id', userId)
    .not('finalizado_em', 'is', null)
    .in('syllabus_item_id', itemIds)
    .order('finalizado_em', { ascending: false })

  const ultimaSessaoPorItem = {}
  for (const s of sessoes ?? []) {
    if (!ultimaSessaoPorItem[s.syllabus_item_id]) ultimaSessaoPorItem[s.syllabus_item_id] = s
  }

  return revisoes.map((r) => ({ ...r, ultima_sessao: ultimaSessaoPorItem[r.syllabus_item_id] ?? null }))
}

export async function listarRevisoes(req, res) {
  const { data, error } = await supabaseAdmin
    .from('reviews')
    .select('*, syllabus_items(assunto, subassunto, syllabus_subject_id, syllabus_subjects(nome))')
    .eq('user_id', req.usuario.id)
    .order('agendada_para', { ascending: true })

  if (error) return res.status(500).json({ erro: error.message })

  const enriquecidas = await enriquecerComUltimaSessao(req.usuario.id, data)

  const hoje = new Date().toISOString().slice(0, 10)
  res.json({
    hoje: enriquecidas.filter((r) => !r.concluida && r.agendada_para === hoje),
    atrasadas: enriquecidas.filter((r) => !r.concluida && r.agendada_para < hoje),
    proximas: enriquecidas.filter((r) => !r.concluida && r.agendada_para > hoje),
    concluidas: enriquecidas.filter((r) => r.concluida),
  })
}

// Chamado pelo botão "Agendar revisão" do Vértice IA e do Focus Mode. Primeiro
// agendamento usa o intervalo do modelo de estudo; os seguintes (concluirRevisao)
// usam SM-2 de verdade a partir daqui.
export async function agendarRevisao(req, res) {
  const { syllabusItemId, tipo, diasAPartirDeHoje } = req.body
  if (!syllabusItemId) return res.status(400).json({ erro: 'syllabusItemId é obrigatório.' })

  let dias = diasAPartirDeHoje
  if (dias === undefined) {
    const { data: profile } = await supabaseAdmin.from('profiles').select('modelo_estudo').eq('id', req.usuario.id).single()
    dias = primeiroIntervaloRevisao(profile?.modelo_estudo)
  }
  const data = new Date()
  data.setDate(data.getDate() + dias)

  const { data: revisao, error } = await supabaseAdmin
    .from('reviews')
    .insert({
      user_id: req.usuario.id,
      syllabus_item_id: syllabusItemId,
      tipo: tipo ?? 'flashcard',
      agendada_para: data.toISOString().slice(0, 10),
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(revisao)
}

// Ao concluir, calcula a próxima revisão com SM-2 de verdade (ver services/sm2.js):
// intervalo CRESCE multiplicativamente a cada acerto seguido, em vez da tabela fixa
// antiga (sempre 2/5/10/21 dias independente do histórico) — um assunto revisado bem
// várias vezes seguidas passa a ser revisado cada vez mais raramente.
//
// Como "reviews" não guardava ease_factor/repeticoes antes, usamos o histórico de
// revisões concluídas do mesmo syllabus_item_id pra reconstruir o estado: cada
// conclusão anterior é tratada como um "replay" do SM-2 a partir do estado inicial
// (ease_factor=2.5, repeticoes=0), então o estado reconstruído aqui bate exatamente
// com o que teria sido calculado incrementalmente, sem precisar de migração de schema.
export async function concluirRevisao(req, res) {
  const { desempenho } = req.body // 1-5 (escala exibida ao usuário, mapeada pra 0-5 do SM-2)
  if (!desempenho) return res.status(400).json({ erro: 'desempenho (1-5) é obrigatório.' })

  const { data: revisao, error: erroBusca } = await supabaseAdmin
    .from('reviews')
    .select('syllabus_item_id, tipo')
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .single()

  if (erroBusca) return res.status(404).json({ erro: 'Revisão não encontrada.' })

  const { data: historico } = await supabaseAdmin
    .from('reviews')
    .select('desempenho')
    .eq('user_id', req.usuario.id)
    .eq('syllabus_item_id', revisao.syllabus_item_id)
    .eq('concluida', true)
    .order('criado_em', { ascending: true })

  let estado = { easeFactor: 2.5, repeticoes: 0 }
  for (const h of historico ?? []) {
    estado = calcularProximaRevisaoSM2({ ...estado, qualidade: h.desempenho })
  }
  const resultado = calcularProximaRevisaoSM2({ ...estado, qualidade: desempenho })

  await supabaseAdmin.from('reviews').update({ concluida: true, desempenho }).eq('id', req.params.id)
  await creditarRevisaoConcluida(req.usuario.id, req.params.id)

  const proximaData = new Date()
  proximaData.setDate(proximaData.getDate() + resultado.intervaloDias)

  const { data: proximaRevisao } = await supabaseAdmin
    .from('reviews')
    .insert({
      user_id: req.usuario.id,
      syllabus_item_id: revisao.syllabus_item_id,
      tipo: revisao.tipo,
      agendada_para: proximaData.toISOString().slice(0, 10),
    })
    .select()
    .single()

  res.json({ concluida: true, proximaRevisao, intervaloDias: resultado.intervaloDias })
}
