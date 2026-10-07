import { supabaseAdmin } from '../config/supabaseClient.js'

export async function listarCategorias(req, res) {
  const { data, error } = await supabaseAdmin
    .from('custom_categories')
    .select('*')
    .eq('user_id', req.usuario.id)
    .order('criado_em', { ascending: true })

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function criarCategoria(req, res) {
  const { label, corHex } = req.body
  if (!label?.trim()) return res.status(400).json({ erro: 'label é obrigatório.' })

  const chave = label
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')

  const { data, error } = await supabaseAdmin
    .from('custom_categories')
    .insert({ user_id: req.usuario.id, chave, label: label.trim(), cor_hex: corHex ?? '#8A93A0' })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') return res.status(409).json({ erro: 'Você já tem uma categoria com esse nome.' })
    return res.status(500).json({ erro: error.message })
  }
  res.status(201).json(data)
}

export async function removerCategoria(req, res) {
  const { error } = await supabaseAdmin.from('custom_categories').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
