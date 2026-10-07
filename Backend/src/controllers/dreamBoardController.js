import { supabaseAdmin } from '../config/supabaseClient.js'

const BUCKET = 'dream-board-photos'
const MAX_FOTOS = 6

async function garantirBoard(userId) {
  const { data: existente } = await supabaseAdmin.from('dream_boards').select('*').eq('user_id', userId).maybeSingle()
  if (existente) return existente

  const { data: novo, error } = await supabaseAdmin.from('dream_boards').insert({ user_id: userId }).select().single()
  if (error) throw error
  return novo
}

// Quadro dos Sonhos (item 17): até 6 fotos + layout escolhido, exibido antes/durante a
// sessão de estudo. Fotos vão para o Supabase Storage (bucket dream-board-photos).
export async function obterQuadro(req, res) {
  const board = await garantirBoard(req.usuario.id)

  const { data: fotos } = await supabaseAdmin
    .from('dream_board_photos')
    .select('*')
    .eq('dream_board_id', board.id)
    .order('ordem', { ascending: true })

  res.json({ ...board, fotos: fotos ?? [] })
}

export async function atualizarLayout(req, res) {
  const { layout } = req.body
  if (!['grade', 'colagem', 'destaque_central'].includes(layout)) {
    return res.status(400).json({ erro: 'layout inválido.' })
  }

  const board = await garantirBoard(req.usuario.id)
  const { data, error } = await supabaseAdmin
    .from('dream_boards')
    .update({ layout, atualizado_em: new Date().toISOString() })
    .eq('id', board.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function uploadFoto(req, res) {
  if (!req.file) return res.status(400).json({ erro: 'Nenhuma imagem enviada.' })

  const board = await garantirBoard(req.usuario.id)

  const { count } = await supabaseAdmin
    .from('dream_board_photos')
    .select('*', { count: 'exact', head: true })
    .eq('dream_board_id', board.id)

  if ((count ?? 0) >= MAX_FOTOS) {
    return res.status(422).json({ erro: `Máximo de ${MAX_FOTOS} fotos no Quadro dos Sonhos.` })
  }

  const caminho = `${req.usuario.id}/${Date.now()}-${req.file.originalname}`
  const { error: erroUpload } = await supabaseAdmin.storage.from(BUCKET).upload(caminho, req.file.buffer, {
    contentType: req.file.mimetype,
  })

  if (erroUpload) return res.status(500).json({ erro: erroUpload.message })

  const { data: urlPublica } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(caminho)

  const { data, error } = await supabaseAdmin
    .from('dream_board_photos')
    .insert({
      user_id: req.usuario.id,
      dream_board_id: board.id,
      url: urlPublica.publicUrl,
      legenda: req.body.legenda ?? null,
      ordem: count ?? 0,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerFoto(req, res) {
  const { error } = await supabaseAdmin.from('dream_board_photos').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
