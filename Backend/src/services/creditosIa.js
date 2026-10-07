import { supabaseAdmin } from '../config/supabaseClient.js'

// Controle de uso de IA por créditos mensais do plano (seção 9 do documento mestre),
// substituindo o antigo modelo BYOK. Cada chamada de IA (extração de edital, geração
// de questões, Vértice IA) decrementa o saldo do usuário conforme o plano contratado.
const LIMITE_POR_PLANO = {
  trial: 300, // trial libera o plano Performance completo
  essencial: 50,
  performance: 300,
  elite: 1000,
}

function periodoAtual() {
  const hoje = new Date()
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`
}

export class LimiteIaAtingidoError extends Error {
  constructor(limite) {
    super(`Você atingiu o limite de IA do seu plano este mês (${limite} créditos).`)
    this.name = 'LimiteIaAtingidoError'
    this.limite = limite
  }
}

export async function obterUsoAtual(userId) {
  const { data: profile } = await supabaseAdmin.from('profiles').select('plano').eq('id', userId).single()
  const limite = LIMITE_POR_PLANO[profile?.plano ?? 'trial'] ?? LIMITE_POR_PLANO.trial

  const { data: uso } = await supabaseAdmin
    .from('ai_usage_monthly')
    .select('creditos_usados')
    .eq('user_id', userId)
    .eq('periodo_referencia', periodoAtual())
    .maybeSingle()

  return { usados: uso?.creditos_usados ?? 0, limite, plano: profile?.plano ?? 'trial' }
}

// Verifica saldo e, se houver, debita `custo` créditos atomicamente via upsert.
// Lança LimiteIaAtingidoError se o saldo não cobrir o custo — quem chama deve tratar
// esse erro e devolver a mensagem de upgrade em vez de um erro técnico genérico.
export async function debitarCreditos(userId, custo = 1) {
  const { usados, limite } = await obterUsoAtual(userId)

  if (usados + custo > limite) {
    throw new LimiteIaAtingidoError(limite)
  }

  const periodo = periodoAtual()
  const { data: existente } = await supabaseAdmin
    .from('ai_usage_monthly')
    .select('id, creditos_usados')
    .eq('user_id', userId)
    .eq('periodo_referencia', periodo)
    .maybeSingle()

  if (existente) {
    await supabaseAdmin
      .from('ai_usage_monthly')
      .update({ creditos_usados: existente.creditos_usados + custo, atualizado_em: new Date().toISOString() })
      .eq('id', existente.id)
  } else {
    await supabaseAdmin.from('ai_usage_monthly').insert({ user_id: userId, periodo_referencia: periodo, creditos_usados: custo })
  }

  return { usados: usados + custo, limite }
}
