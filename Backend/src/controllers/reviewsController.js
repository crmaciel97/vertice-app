import { supabaseAdmin } from '../config/supabaseClient.js'
import { primeiroIntervaloRevisao } from '../services/modelosEstudo.js'
import { creditarRevisaoConcluida } from '../services/vPoints.js'

export async function listarRevisoes(req, res) {
  const { data, error } = await supabaseAdmin
    .from('reviews')
    .select('*, syllabus_items(assunto, subassunto, syllabus_subject_id, syllabus_subjects(nome))')
    .eq('user_id', req.usuario.id)
    .order('agendada_para', { ascending: true })

  if (error) return res.status(500).json({ erro: error.message })

  const hoje = new Date().toISOString().slice(0, 10)
  res.json({
    hoje: data.filter((r) => !r.concluida && r.agendada_para === hoje),
    atrasadas: data.filter((r) => !r.concluida && r.agendada_para < hoje),
    proximas: data.filter((r) => !r.concluida && r.agendada_para > hoje),
    concluidas: data.filter((r) => r.concluida),
  })
}

// Chamado pelo botão "Agendar revisão" do Vértice IA e do Focus Mode. Revisão
// adaptativa (seção 8.8): não usa 1-7-30 fixo — o próximo intervalo depende do
// desempenho informado na última revisão (repeticaoDesempenho 1-5).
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

// Ao concluir, calcula a próxima revisão adaptativamente: desempenho alto espaça mais,
// desempenho baixo traz a próxima revisão para mais perto (seção 8.8).
export async function concluirRevisao(req, res) {
  const { desempenho } = req.body // 1-5
  if (!desempenho) return res.status(400).json({ erro: 'desempenho (1-5) é obrigatório.' })

  const { data: revisao, error: erroBusca } = await supabaseAdmin
    .from('reviews')
    .select('syllabus_item_id, tipo')
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .single()

  if (erroBusca) return res.status(404).json({ erro: 'Revisão não encontrada.' })

  await supabaseAdmin.from('reviews').update({ concluida: true, desempenho }).eq('id', req.params.id)
  await creditarRevisaoConcluida(req.usuario.id, req.params.id)

  // intervalo adaptativo simples: desempenho 1-2 = 2 dias, 3 = 5 dias, 4 = 10 dias, 5 = 21 dias
  const intervalos = { 1: 2, 2: 2, 3: 5, 4: 10, 5: 21 }
  const proximaData = new Date()
  proximaData.setDate(proximaData.getDate() + intervalos[desempenho])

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

  res.json({ concluida: true, proximaRevisao })
}
