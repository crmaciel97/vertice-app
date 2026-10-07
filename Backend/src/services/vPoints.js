import { supabaseAdmin } from '../config/supabaseClient.js'

// Sistema de V-Points (pedido do usuário: "recompensas mais didático e simples,
// contabilizando de maneira correta") — antes não existia saldo real, só uma barra de
// progresso por regra sem nenhuma ação de "resgatar" de fato. Agora cada ação relevante
// credita pontos reais num ledger (histórico auditável) e profiles.v_points é o saldo
// corrente — resgatar uma recompensa debita de verdade.
//
// Tabela de conversão (simples e defensável, não arbitrária):
//   1 hora de estudo finalizada     = 10 VP
//   1 questão respondida CERTA      = 2 VP (errar não credita nem debita — sem punição)
//   1 simulado concluído            = 20 VP (bônus por completar, além dos pontos das questões)
//   1 revisão concluída             = 5 VP
//   1 redação avaliada              = 15 VP
export const PONTOS_POR_MOTIVO = {
  hora_estudo: 10, // por hora (fracionado — ver creditarHorasEstudo)
  questao_certa: 2,
  simulado_concluido: 20,
  revisao_concluida: 5,
  redacao_avaliada: 15,
}

async function creditarOuDebitar(userId, pontos, motivo, referenciaId = null) {
  if (pontos === 0) return

  await supabaseAdmin.from('v_points_ledger').insert({ user_id: userId, pontos, motivo, referencia_id: referenciaId })

  const { data: profile } = await supabaseAdmin.from('profiles').select('v_points').eq('id', userId).single()
  const novoSaldo = Math.max(0, (profile?.v_points ?? 0) + pontos)
  await supabaseAdmin.from('profiles').update({ v_points: novoSaldo }).eq('id', userId)

  return novoSaldo
}

export async function creditarHorasEstudo(userId, duracaoSegundos, studySessionId) {
  const horas = duracaoSegundos / 3600
  const pontos = Math.round(horas * PONTOS_POR_MOTIVO.hora_estudo)
  return creditarOuDebitar(userId, pontos, 'hora_estudo', studySessionId)
}

export async function creditarQuestoesCertas(userId, quantidadeCertas, referenciaId) {
  const pontos = quantidadeCertas * PONTOS_POR_MOTIVO.questao_certa
  return creditarOuDebitar(userId, pontos, 'questao_certa', referenciaId)
}

export async function creditarSimuladoConcluido(userId, mockExamId) {
  return creditarOuDebitar(userId, PONTOS_POR_MOTIVO.simulado_concluido, 'simulado_concluido', mockExamId)
}

export async function creditarRevisaoConcluida(userId, reviewId) {
  return creditarOuDebitar(userId, PONTOS_POR_MOTIVO.revisao_concluida, 'revisao_concluida', reviewId)
}

export async function creditarRedacaoAvaliada(userId, essayId) {
  return creditarOuDebitar(userId, PONTOS_POR_MOTIVO.redacao_avaliada, 'redacao_avaliada', essayId)
}

export class SaldoInsuficienteError extends Error {
  constructor(saldoAtual, custo) {
    super(`Saldo insuficiente: você tem ${saldoAtual} VP, a recompensa custa ${custo} VP.`)
    this.name = 'SaldoInsuficienteError'
  }
}

// Resgata uma recompensa: debita o custo do saldo (nunca deixa negativo — lança erro se
// não tiver saldo suficiente) e registra em reward_redemptions para histórico.
export async function resgatarRecompensa(userId, rewardId) {
  const { data: reward } = await supabaseAdmin.from('rewards').select('custo_vpoints').eq('id', rewardId).eq('user_id', userId).single()
  if (!reward) throw new Error('Recompensa não encontrada.')

  const { data: profile } = await supabaseAdmin.from('profiles').select('v_points').eq('id', userId).single()
  const saldoAtual = profile?.v_points ?? 0

  if (saldoAtual < reward.custo_vpoints) {
    throw new SaldoInsuficienteError(saldoAtual, reward.custo_vpoints)
  }

  await creditarOuDebitar(userId, -reward.custo_vpoints, 'resgate_recompensa', rewardId)
  const { data: resgate } = await supabaseAdmin.from('reward_redemptions').insert({ user_id: userId, reward_id: rewardId }).select().single()

  return { novoSaldo: saldoAtual - reward.custo_vpoints, resgate }
}
