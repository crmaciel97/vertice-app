import { supabaseAdmin } from '../config/supabaseClient.js'

// GET /bizus?targetExamId=&disciplina= — lista com filtros opcionais.
export async function listarBizus(req, res) {
  const { targetExamId, disciplina } = req.query

  let query = supabaseAdmin.from('bizus').select('*').eq('user_id', req.usuario.id).order('disciplina').order('criado_em', { ascending: false })

  if (targetExamId) query = query.eq('target_exam_id', targetExamId)
  if (disciplina) query = query.eq('disciplina', disciplina)

  const { data, error } = await query
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function criarBizu(req, res) {
  const { targetExamId, disciplina, titulo, conteudo, tipo } = req.body
  if (!disciplina || !titulo || !conteudo) return res.status(400).json({ erro: 'disciplina, titulo e conteudo são obrigatórios.' })

  const { data, error } = await supabaseAdmin
    .from('bizus')
    .insert({
      user_id: req.usuario.id,
      target_exam_id: targetExamId || null,
      disciplina,
      titulo,
      conteudo,
      tipo: tipo || 'mnemonico',
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function atualizarBizu(req, res) {
  const { disciplina, titulo, conteudo, tipo, favorito } = req.body

  const atualizacao = {}
  if (disciplina !== undefined) atualizacao.disciplina = disciplina
  if (titulo !== undefined) atualizacao.titulo = titulo
  if (conteudo !== undefined) atualizacao.conteudo = conteudo
  if (tipo !== undefined) atualizacao.tipo = tipo
  if (favorito !== undefined) atualizacao.favorito = favorito

  const { data, error } = await supabaseAdmin
    .from('bizus')
    .update(atualizacao)
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function removerBizu(req, res) {
  const { error } = await supabaseAdmin.from('bizus').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
