import { supabaseAdmin } from '../config/supabaseClient.js'

// Retorna o profile do usuário autenticado — usado pelo Frontend para saber se o
// onboarding já foi concluído e se o trial/plano ainda está ativo.
export async function buscarMeuProfile(req, res) {
  const { data, error } = await supabaseAdmin.from('profiles').select('*').eq('id', req.usuario.id).single()

  if (error) {
    return res.status(404).json({ erro: 'Profile não encontrado.' })
  }

  res.json(data)
}

// Edição de perfil (item 16 do feedback): nome, telefone, data de nascimento, bio,
// cargo-alvo e tema. E-mail/senha continuam só pelo Supabase Auth (nunca reimplementados
// aqui), conforme seção 5 do documento mestre.
export async function atualizarMeuProfile(req, res) {
  const { nomeCompleto, telefone, dataNascimento, bio, cargoAlvo, temaPreferido, horasSemanaisDisponiveis, situacaoTrabalho } = req.body

  const atualizacao = { atualizado_em: new Date().toISOString() }
  if (nomeCompleto !== undefined) atualizacao.nome_completo = nomeCompleto
  if (telefone !== undefined) atualizacao.telefone = telefone
  if (dataNascimento !== undefined) atualizacao.data_nascimento = dataNascimento || null
  if (bio !== undefined) atualizacao.bio = bio
  if (cargoAlvo !== undefined) atualizacao.cargo_alvo = cargoAlvo
  if (temaPreferido !== undefined) atualizacao.tema_preferido = temaPreferido
  if (horasSemanaisDisponiveis !== undefined) atualizacao.horas_semanais_disponiveis = horasSemanaisDisponiveis
  if (situacaoTrabalho !== undefined) atualizacao.situacao_trabalho = situacaoTrabalho

  const { data, error } = await supabaseAdmin.from('profiles').update(atualizacao).eq('id', req.usuario.id).select().single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}
