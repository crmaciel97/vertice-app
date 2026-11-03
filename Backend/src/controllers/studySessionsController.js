import { supabaseAdmin } from '../config/supabaseClient.js'
import { creditarHorasEstudo, creditarQuestoesCertas } from '../services/vPoints.js'
import { calcularSequencia } from '../services/sequenciaEstudo.js'

// Sessão de Estudo / Focus Mode (seção 8.7). Inicia uma sessão vinculada a um assunto
// do edital (normalmente o que o Motor Vértice priorizou), e ao finalizar registra os
// dados que retroalimentam o próprio motor: dificuldade percebida, questões/acertos,
// e atualiza o domínio estimado do assunto.
export async function iniciarSessao(req, res) {
  const { syllabusItemId, tipo, tecnica } = req.body
  if (!tipo) return res.status(400).json({ erro: 'tipo é obrigatório.' })

  const { data, error } = await supabaseAdmin
    .from('study_sessions')
    .insert({ user_id: req.usuario.id, syllabus_item_id: syllabusItemId ?? null, tipo, tecnica: tecnica ?? null })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function finalizarSessao(req, res) {
  const {
    duracaoLiquidaSegundos,
    paginasLidas,
    questoesFeitas,
    questoesAcertos,
    dificuldadePercebida,
    retencaoPercebida,
    anotacao,
    pontoDeParada,
  } = req.body

  const { data: sessao, error } = await supabaseAdmin
    .from('study_sessions')
    .update({
      duracao_liquida_segundos: duracaoLiquidaSegundos ?? 0,
      paginas_lidas: paginasLidas ?? null,
      questoes_feitas: questoesFeitas ?? null,
      questoes_acertos: questoesAcertos ?? null,
      dificuldade_percebida: dificuldadePercebida ?? null,
      retencao_percebida: retencaoPercebida ?? null,
      anotacao: anotacao ?? null,
      ponto_de_parada: pontoDeParada ?? null,
      finalizado_em: new Date().toISOString(),
    })
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })

  // Retroalimenta o domínio estimado do assunto a partir do aproveitamento em questões
  // desta sessão — só quando o usuário de fato registrou questões (evita zerar o domínio
  // de um assunto que teve só uma sessão de teoria, sem questões).
  if (sessao.syllabus_item_id && questoesFeitas > 0) {
    const aproveitamento = (questoesAcertos / questoesFeitas) * 100
    await supabaseAdmin
      .from('syllabus_items')
      .update({ dominio_estimado: Math.round(aproveitamento), atualizado_em: new Date().toISOString() })
      .eq('id', sessao.syllabus_item_id)
      .eq('user_id', req.usuario.id)
  } else if (sessao.syllabus_item_id) {
    // mesmo sem questões, tocar no assunto zera o "tempo sem revisar" do Motor Vértice
    await supabaseAdmin
      .from('syllabus_items')
      .update({ atualizado_em: new Date().toISOString() })
      .eq('id', sessao.syllabus_item_id)
      .eq('user_id', req.usuario.id)
  }

  // V-Points: credita pela hora estudada e pelas questões certas desta sessão —
  // sessões descartadas (nunca finalizadas) nunca chegam aqui, então não geram pontos.
  if (sessao.duracao_liquida_segundos > 0) {
    await creditarHorasEstudo(req.usuario.id, sessao.duracao_liquida_segundos, sessao.id)
  }
  if (questoesAcertos > 0) {
    await creditarQuestoesCertas(req.usuario.id, questoesAcertos, sessao.id)
  }

  res.json(sessao)
}

// Descarta uma sessão iniciada mas nunca finalizada (usuário desistiu no meio do
// cronômetro) — remove do banco em vez de deixar lixo com duração 0 no histórico.
export async function descartarSessao(req, res) {
  const { error } = await supabaseAdmin
    .from('study_sessions')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .is('finalizado_em', null)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

export async function listarSessoesRecentes(req, res) {
  const { data, error } = await supabaseAdmin
    .from('study_sessions')
    .select('*, syllabus_items(assunto, syllabus_subject_id)')
    .eq('user_id', req.usuario.id)
    .order('iniciado_em', { ascending: false })
    .limit(20)

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// GET /study-sessions/sequencia — sequência de dias estudando (streak atual + recorde).
export async function obterSequencia(req, res) {
  try {
    const seq = await calcularSequencia(req.usuario.id)
    res.json(seq)
  } catch (e) {
    res.status(500).json({ erro: e.message })
  }
}
