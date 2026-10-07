import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularMetricasEdital } from '../services/metricasEdital.js'

// Edital em checklist manual: o usuário cadastra matéria → assunto → subassunto (como na
// planilha de referência) e marca manualmente o status de Teoria/Questões/Revisão.
// Não há extração automática por IA nesta fase — isso é um módulo futuro opcional.
//
// Estrutura: syllabi (1 por concurso) -> syllabus_subjects (matérias) -> syllabus_items
// (assunto/subassunto, com o campo "estado" servindo de checklist geral).

export async function listarEdital(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: syllabus, error: erroSyllabus } = await supabaseAdmin
    .from('syllabi')
    .select('*')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (erroSyllabus) return res.status(500).json({ erro: erroSyllabus.message })
  if (!syllabus) return res.json({ syllabus: null, materias: [] })

  const { data: materias, error: erroMaterias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('*, syllabus_items(*)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', req.usuario.id)
    .order('ordem', { ascending: true })

  if (erroMaterias) return res.status(500).json({ erro: erroMaterias.message })

  // ordena os itens de cada matéria pelo campo "ordem"
  const materiasOrdenadas = (materias ?? []).map((m) => ({
    ...m,
    syllabus_items: (m.syllabus_items ?? []).sort((a, b) => a.ordem - b.ordem),
  }))

  res.json({ syllabus, materias: materiasOrdenadas })
}

// Cobertura e domínio por disciplina (item 1 do prompt de correção) — cálculo real,
// não estimado no frontend: cobertura_disciplina = itens != nao_iniciado / total * 100;
// dominio_disciplina = média(acertos/tentativas) dos itens com tentativas > 0.
export async function obterMetricas(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const metricas = await calcularMetricasEdital(req.usuario.id, targetExamId)
  res.json(metricas)
}

export async function criarOuObterSyllabus(req, res) {
  const { targetExamId } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: existente } = await supabaseAdmin
    .from('syllabi')
    .select('*')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (existente) return res.json(existente)

  const { data: novo, error } = await supabaseAdmin
    .from('syllabi')
    .insert({ user_id: req.usuario.id, target_exam_id: targetExamId, status_extracao: 'confirmado' })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(novo)
}

export async function criarMateria(req, res) {
  const { syllabusId, nome, pesoEdital } = req.body
  if (!syllabusId || !nome) return res.status(400).json({ erro: 'syllabusId e nome são obrigatórios.' })

  const { count } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('*', { count: 'exact', head: true })
    .eq('syllabus_id', syllabusId)

  const { data, error } = await supabaseAdmin
    .from('syllabus_subjects')
    .insert({ user_id: req.usuario.id, syllabus_id: syllabusId, nome, peso_edital: pesoEdital ?? 1, ordem: count ?? 0 })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerMateria(req, res) {
  const { error } = await supabaseAdmin
    .from('syllabus_subjects')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

export async function criarItem(req, res) {
  const { syllabusSubjectId, assunto, subassunto } = req.body
  if (!syllabusSubjectId || !assunto) {
    return res.status(400).json({ erro: 'syllabusSubjectId e assunto são obrigatórios.' })
  }

  const { count } = await supabaseAdmin
    .from('syllabus_items')
    .select('*', { count: 'exact', head: true })
    .eq('syllabus_subject_id', syllabusSubjectId)

  const { data, error } = await supabaseAdmin
    .from('syllabus_items')
    .insert({
      user_id: req.usuario.id,
      syllabus_subject_id: syllabusSubjectId,
      assunto,
      subassunto: subassunto ?? null,
      ordem: count ?? 0,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

// Atualiza o checklist manual (Teoria/Questões/Revisão) de um item — aqui reaproveitamos
// o campo "estado" (nao_iniciado, estudando, primeira_leitura, revisando, consolidado)
// como o equivalente ao "progresso" calculado da planilha: o Frontend decide o próximo
// estado a partir de quais das 3 caixas (teoria/questoes/revisao) estão marcadas.
export async function atualizarItem(req, res) {
  const { estado, dominioEstimado, teoriaFeita, questoesFeitas, revisaoFeita, pesoPrioridade } = req.body

  const atualizacao = { atualizado_em: new Date().toISOString() }
  if (estado !== undefined) atualizacao.estado = estado
  if (dominioEstimado !== undefined) atualizacao.dominio_estimado = dominioEstimado
  if (teoriaFeita !== undefined) atualizacao.teoria_feita = teoriaFeita
  if (questoesFeitas !== undefined) atualizacao.questoes_feitas = questoesFeitas
  if (revisaoFeita !== undefined) atualizacao.revisao_feita = revisaoFeita
  if (pesoPrioridade !== undefined) atualizacao.peso_prioridade = pesoPrioridade

  const { data, error } = await supabaseAdmin
    .from('syllabus_items')
    .update(atualizacao)
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function removerItem(req, res) {
  const { error } = await supabaseAdmin
    .from('syllabus_items')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
