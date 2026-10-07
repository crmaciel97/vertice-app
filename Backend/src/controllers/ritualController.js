import { supabaseAdmin } from '../config/supabaseClient.js'

const ITENS_PADRAO = [
  'Organizar o ambiente de estudo',
  'Olhar o plano de estudos e ver o que vai estudar',
  'Escolher sua estratégia de estudo',
  'Selecionar sua playlist adequada',
  'Colocar o celular de lado ou em modo avião',
]

// Ritual pré-estudo (item 17): checklist configurável marcado antes de cada sessão.
// Todo usuário recebe os 5 itens padrão descritos no pedido; pode editar a lista.
export async function listarRitual(req, res) {
  const { data } = await supabaseAdmin
    .from('ritual_items')
    .select('*')
    .eq('user_id', req.usuario.id)
    .eq('ativo', true)
    .order('ordem', { ascending: true })

  if (data && data.length > 0) return res.json(data)

  // primeira vez: cria os itens padrão
  const linhas = ITENS_PADRAO.map((descricao, ordem) => ({ user_id: req.usuario.id, descricao, ordem }))
  const { data: criados, error } = await supabaseAdmin.from('ritual_items').insert(linhas).select()
  if (error) return res.status(500).json({ erro: error.message })
  res.json(criados.sort((a, b) => a.ordem - b.ordem))
}

export async function criarItemRitual(req, res) {
  const { descricao } = req.body
  if (!descricao?.trim()) return res.status(400).json({ erro: 'descricao é obrigatória.' })

  const { count } = await supabaseAdmin
    .from('ritual_items')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.usuario.id)

  const { data, error } = await supabaseAdmin
    .from('ritual_items')
    .insert({ user_id: req.usuario.id, descricao: descricao.trim(), ordem: count ?? 0 })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerItemRitual(req, res) {
  const { error } = await supabaseAdmin.from('ritual_items').update({ ativo: false }).eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

export async function marcarConclusaoRitual(req, res) {
  const { ritualItemId, studySessionId } = req.body
  if (!ritualItemId) return res.status(400).json({ erro: 'ritualItemId é obrigatório.' })

  const { data, error } = await supabaseAdmin
    .from('ritual_completions')
    .insert({ user_id: req.usuario.id, ritual_item_id: ritualItemId, study_session_id: studySessionId ?? null })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}
