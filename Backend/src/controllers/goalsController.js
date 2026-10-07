import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularProgressoMetas } from '../services/progressoMetas.js'

// Item 14: valor_atual vem calculado a partir do que foi REALIZADO de verdade (sessões
// de estudo reais), não do que foi só planejado nem de um número estático no banco.
export async function listarMetas(req, res) {
  const { data, error } = await supabaseAdmin
    .from('goals')
    .select('*, syllabus_subjects(nome)')
    .eq('user_id', req.usuario.id)
    .order('criado_em', { ascending: false })

  if (error) return res.status(500).json({ erro: error.message })

  const comProgresso = await calcularProgressoMetas(req.usuario.id, data)
  res.json(comProgresso)
}

export async function criarMeta(req, res) {
  const { tipo, escopo, syllabusSubjectId, metaValor, periodo } = req.body
  if (!tipo || metaValor === undefined) return res.status(400).json({ erro: 'tipo e metaValor são obrigatórios.' })

  const { data, error } = await supabaseAdmin
    .from('goals')
    .insert({
      user_id: req.usuario.id,
      tipo,
      escopo: escopo ?? 'global',
      syllabus_subject_id: syllabusSubjectId ?? null,
      meta_valor: metaValor,
      periodo: periodo ?? 'semanal',
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerMeta(req, res) {
  const { error } = await supabaseAdmin.from('goals').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
