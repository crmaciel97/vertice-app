import { supabaseAdmin } from '../config/supabaseClient.js'
import { podeCriarConcurso, LIMITE_CONCURSOS } from '../services/planosAssinatura.js'

export async function listarConcursos(req, res) {
  const { data, error } = await supabaseAdmin
    .from('target_exams')
    .select('*')
    .eq('user_id', req.usuario.id)
    .eq('ativo', true)
    .order('prioridade', { ascending: true })

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// Cada concurso tem seu próprio edital, isolado por target_exam_id — cadastrar um
// segundo concurso aqui é o que permite ter provas diferentes sem misturar as
// disciplinas de uma com as da outra (seção 8.16 do documento mestre).
export async function criarConcurso(req, res) {
  const { nome, cargo, orgao, banca, dataProva, materiasFortes, materiasFracas } = req.body
  if (!nome?.trim()) return res.status(400).json({ erro: 'nome é obrigatório.' })

  const { count } = await supabaseAdmin
    .from('target_exams')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.usuario.id)
    .eq('ativo', true)

  // Limite de concursos ativos do plano (LIMITE_CONCURSOS em planosAssinatura.js).
  const { data: perfil } = await supabaseAdmin.from('profiles').select('plano').eq('id', req.usuario.id).single()
  const plano = perfil?.plano ?? 'trial'
  if (!podeCriarConcurso(plano, count ?? 0)) {
    const limite = LIMITE_CONCURSOS[plano] ?? LIMITE_CONCURSOS.trial
    return res.status(403).json({
      erro: `Seu plano permite ${limite} concurso${limite > 1 ? 's' : ''} ativo${limite > 1 ? 's' : ''}. Remova um concurso ou mude de plano para cadastrar outro.`,
      limiteConcursos: true,
    })
  }

  const { data, error } = await supabaseAdmin
    .from('target_exams')
    .insert({
      user_id: req.usuario.id,
      nome_concurso: nome.trim(),
      cargo: cargo || null,
      orgao: orgao || null,
      banca: banca || null,
      data_prova: dataProva || null,
      data_prova_estimada: !dataProva,
      prioridade: (count ?? 0) + 1,
      materias_fortes: materiasFortes ?? [],
      materias_fracas: materiasFracas ?? [],
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function atualizarConcurso(req, res) {
  const { nome, cargo, orgao, banca, dataProva, prioridade } = req.body

  const atualizacao = {}
  if (nome !== undefined) atualizacao.nome_concurso = nome
  if (cargo !== undefined) atualizacao.cargo = cargo
  if (orgao !== undefined) atualizacao.orgao = orgao
  if (banca !== undefined) atualizacao.banca = banca
  if (dataProva !== undefined) {
    atualizacao.data_prova = dataProva || null
    atualizacao.data_prova_estimada = !dataProva
  }
  if (prioridade !== undefined) atualizacao.prioridade = prioridade

  const { data, error } = await supabaseAdmin
    .from('target_exams')
    .update(atualizacao)
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// Nunca deleta de verdade (o usuário pode ter sessões, simulados etc. vinculados) —
// só desativa, saindo da lista de concursos ativos.
export async function desativarConcurso(req, res) {
  const { error } = await supabaseAdmin
    .from('target_exams')
    .update({ ativo: false })
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)

  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
