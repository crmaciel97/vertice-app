import { supabaseAdmin } from '../config/supabaseClient.js'

const MS_POR_DIA = 1000 * 60 * 60 * 24

function inicioPeriodo(periodo) {
  const hoje = new Date()
  if (periodo === 'semanal') {
    const inicio = new Date(hoje)
    inicio.setDate(hoje.getDate() - hoje.getDay())
    inicio.setHours(0, 0, 0, 0)
    return inicio
  }
  return new Date(hoje.getFullYear(), hoje.getMonth(), 1)
}

// Item 14: valor_atual de cada meta é calculado dinamicamente a partir do que foi
// REALIZADO de verdade (sessões de estudo reais, question_attempts, simulados) — nunca
// um número estático desatualizado, e nunca baseado só no que foi planejado.
export async function calcularProgressoMetas(userId, metas) {
  if (metas.length === 0) return []

  const periodosNecessarios = [...new Set(metas.map((m) => m.periodo))]
  const dadosPorPeriodo = {}

  for (const periodo of periodosNecessarios) {
    const desde = inicioPeriodo(periodo).toISOString()

    const { data: sessoes } = await supabaseAdmin
      .from('study_sessions')
      .select('duracao_liquida_segundos, questoes_feitas, questoes_acertos')
      .eq('user_id', userId)
      .not('finalizado_em', 'is', null)
      .gte('iniciado_em', desde)

    const { count: revisoesConcluidas } = await supabaseAdmin
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('concluida', true)
      .gte('agendada_para', desde.slice(0, 10))

    const { count: simuladosFeitos } = await supabaseAdmin
      .from('mock_exams')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('criado_em', desde)

    dadosPorPeriodo[periodo] = {
      horas: (sessoes ?? []).reduce((s, x) => s + x.duracao_liquida_segundos, 0) / 3600,
      questoes: (sessoes ?? []).reduce((s, x) => s + (x.questoes_feitas ?? 0), 0),
      acertos: (sessoes ?? []).reduce((s, x) => s + (x.questoes_acertos ?? 0), 0),
      simulados: simuladosFeitos ?? 0,
      revisoes: revisoesConcluidas ?? 0,
    }
  }

  return metas.map((meta) => {
    const dados = dadosPorPeriodo[meta.periodo]
    const valorPorTipo = {
      horas: Number(dados.horas.toFixed(1)),
      questoes: dados.questoes,
      acertos: dados.acertos,
      simulados: dados.simulados,
      revisoes: dados.revisoes,
    }
    return { ...meta, valor_atual: valorPorTipo[meta.tipo] ?? 0 }
  })
}
