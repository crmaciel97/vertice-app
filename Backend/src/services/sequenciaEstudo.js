import { supabaseAdmin } from '../config/supabaseClient.js'

// Sequência de dias estudando ("streak") — o gancho de engajamento mais forte dos apps
// de estudo. Calcula a partir das study_sessions: dias distintos com pelo menos uma
// sessão. Retorna a sequência atual (terminando hoje ou ontem) e o recorde.

function diaLocal(dataIso) {
  // Normaliza para YYYY-MM-DD no fuso do servidor.
  return new Date(dataIso).toISOString().slice(0, 10)
}

function diferencaDias(a, b) {
  return Math.round((new Date(`${a}T00:00:00`) - new Date(`${b}T00:00:00`)) / 86400000)
}

export async function calcularSequencia(userId) {
  const { data, error } = await supabaseAdmin
    .from('study_sessions')
    .select('iniciado_em')
    .eq('user_id', userId)
    .order('iniciado_em', { ascending: false })
    .limit(2000)
  if (error) throw error

  const dias = [...new Set((data ?? []).map((s) => diaLocal(s.iniciado_em)))].sort((a, b) => (a < b ? 1 : -1))
  if (dias.length === 0) return { atual: 0, recorde: 0, estudouHoje: false }

  const hoje = new Date().toISOString().slice(0, 10)
  const estudouHoje = dias[0] === hoje

  // Sequência atual: só conta se o último dia estudado foi hoje ou ontem.
  let atual = 0
  if (dias[0] === hoje || diferencaDias(hoje, dias[0]) === 1) {
    atual = 1
    for (let i = 1; i < dias.length; i++) {
      if (diferencaDias(dias[i - 1], dias[i]) === 1) atual++
      else break
    }
  }

  // Recorde: maior sequência de dias consecutivos em todo o histórico.
  let recorde = 1
  let corrente = 1
  for (let i = 1; i < dias.length; i++) {
    if (diferencaDias(dias[i - 1], dias[i]) === 1) {
      corrente++
      recorde = Math.max(recorde, corrente)
    } else {
      corrente = 1
    }
  }

  return { atual, recorde: Math.max(recorde, atual), estudouHoje }
}
