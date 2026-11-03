import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularRanking } from '../services/rankingSimulados.js'

// Simulados: registro manual de nota/acertos (equivalente à aba EVOLUÇÃO SIMULADOS da
// planilha). O sistema só calcula percentuais e a série de evolução — não gera
// simulados automaticamente nesta fase (isso depende do Tutor IA, módulo futuro).
export async function listarSimulados(req, res) {
  const { targetExamId } = req.query

  let query = supabaseAdmin
    .from('mock_exams')
    .select('*, mock_results(*)')
    .eq('user_id', req.usuario.id)
    .order('data_realizado', { ascending: true })

  if (targetExamId) query = query.eq('target_exam_id', targetExamId)

  const { data, error } = await query
  if (error) return res.status(500).json({ erro: error.message })

  res.json(data)
}

export async function criarSimulado(req, res) {
  const { nome, targetExamId, dataRealizado, totalQuestoes, totalAcertos } = req.body

  if (!nome || totalQuestoes === undefined || totalAcertos === undefined) {
    return res.status(400).json({ erro: 'nome, totalQuestoes e totalAcertos são obrigatórios.' })
  }

  if (totalAcertos > totalQuestoes) {
    return res.status(400).json({ erro: 'totalAcertos não pode ser maior que totalQuestoes.' })
  }

  const { data: simulado, error: erroSimulado } = await supabaseAdmin
    .from('mock_exams')
    .insert({
      user_id: req.usuario.id,
      target_exam_id: targetExamId ?? null,
      nome,
      tipo: 'registro_externo',
      data_realizado: dataRealizado || new Date().toISOString().slice(0, 10),
    })
    .select()
    .single()

  if (erroSimulado) return res.status(500).json({ erro: erroSimulado.message })

  const nota = totalQuestoes > 0 ? Number(((totalAcertos / totalQuestoes) * 100).toFixed(2)) : 0

  const { data: resultado, error: erroResultado } = await supabaseAdmin
    .from('mock_results')
    .insert({
      user_id: req.usuario.id,
      mock_exam_id: simulado.id,
      total_questoes: totalQuestoes,
      total_acertos: totalAcertos,
      nota,
    })
    .select()
    .single()

  if (erroResultado) return res.status(500).json({ erro: erroResultado.message })

  res.status(201).json({ ...simulado, mock_results: [resultado] })
}

export async function removerSimulado(req, res) {
  const { error } = await supabaseAdmin
    .from('mock_exams')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}


// GET /mock-exams/ranking?targetExamId=... — ranking entre usuários do mesmo concurso.
export async function obterRanking(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })
  try {
    const dados = await calcularRanking(targetExamId, req.usuario.id)
    res.json(dados)
  } catch (e) {
    res.status(500).json({ erro: e.message })
  }
}
