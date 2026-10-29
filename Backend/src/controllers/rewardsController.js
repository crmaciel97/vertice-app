import { supabaseAdmin } from '../config/supabaseClient.js'
import { RECOMPENSAS_MODELO } from '../services/recompensasModelo.js'
import { resgatarRecompensa, SaldoInsuficienteError, PONTOS_POR_MOTIVO } from '../services/vPoints.js'

// Recompensas com sistema de V-Points real (pedido do usuário: "mais didático e
// simples, contabilizando corretamente"): o aluno ganha pontos por ações reais
// (hora estudada, questão certa, simulado concluído, revisão concluída, redação
// avaliada — ver services/vPoints.js) e gasta pontos pra resgatar. Antes só existia uma
// barra de progresso por regra, sem saldo acumulado nem ação de resgate de verdade.
export async function listarRecompensas(req, res) {
  let { data } = await supabaseAdmin.from('rewards').select('*').eq('user_id', req.usuario.id).order('custo_vpoints', { ascending: true })

  // primeira visita: popula com os modelos prontos (item 15)
  if (!data || data.length === 0) {
    const linhas = RECOMPENSAS_MODELO.map((r) => ({
      user_id: req.usuario.id,
      nome: r.nome,
      custo_vpoints: r.custoVpoints,
      categoria: r.categoria ?? 'outro',
      eh_modelo: true,
    }))
    const { data: criadas, error } = await supabaseAdmin.from('rewards').insert(linhas).select()
    if (error) return res.status(500).json({ erro: error.message })
    data = criadas.sort((a, b) => a.custo_vpoints - b.custo_vpoints)
  }

  const { data: profile } = await supabaseAdmin.from('profiles').select('v_points').eq('id', req.usuario.id).single()
  const { count: totalResgates } = await supabaseAdmin
    .from('reward_redemptions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', req.usuario.id)

  res.json({
    saldo: profile?.v_points ?? 0,
    totalResgates: totalResgates ?? 0,
    recompensas: data,
    tabelaPontos: PONTOS_POR_MOTIVO,
  })
}

// Histórico de créditos/débitos — explica DE ONDE vieram os pontos, didaticamente.
export async function listarExtrato(req, res) {
  const { data, error } = await supabaseAdmin
    .from('v_points_ledger')
    .select('*')
    .eq('user_id', req.usuario.id)
    .order('criado_em', { ascending: false })
    .limit(50)

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function criarRecompensa(req, res) {
  const { nome, custoVpoints, categoria, descricao } = req.body
  if (!nome || !custoVpoints) return res.status(400).json({ erro: 'nome e custoVpoints são obrigatórios.' })

  const { data, error } = await supabaseAdmin
    .from('rewards')
    .insert({
      user_id: req.usuario.id,
      nome,
      custo_vpoints: custoVpoints,
      categoria: categoria ?? 'outro',
      descricao: descricao ?? null,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function removerRecompensa(req, res) {
  const { error } = await supabaseAdmin.from('rewards').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

// POST /rewards/:id/resgatar — debita o custo do saldo de verdade (antes não existia
// nenhuma ação de resgate, era só uma barra de progresso visual sem efeito nenhum).
export async function resgatar(req, res) {
  try {
    const resultado = await resgatarRecompensa(req.usuario.id, req.params.id)
    res.json(resultado)
  } catch (erro) {
    if (erro instanceof SaldoInsuficienteError) {
      return res.status(422).json({ erro: erro.message })
    }
    res.status(500).json({ erro: erro.message })
  }
}
