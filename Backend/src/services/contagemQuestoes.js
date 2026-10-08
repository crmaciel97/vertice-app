import { supabaseAdmin } from '../config/supabaseClient.js'

// Contagem total de questões feitas pelo aluno (pedido do usuário: "assim como as
// horas, quantas questões ele já fez"), distinguindo duas fontes que nunca se cruzam
// no banco: study_sessions.questoes_feitas (número digitado manualmente ao fechar uma
// sessão de exercícios avulsos) e question_attempts com mock_exam_id preenchido
// (granular, por questão, de simulados gerados pela IA). Soma simples das duas, com o
// detalhe separado pra quem quiser saber a origem.
export async function calcularContagemQuestoes(userId, desde = null) {
  let querySessoes = supabaseAdmin
    .from('study_sessions')
    .select('questoes_feitas, questoes_acertos')
    .eq('user_id', userId)
    .not('finalizado_em', 'is', null)
    .not('questoes_feitas', 'is', null)

  if (desde) querySessoes = querySessoes.gte('iniciado_em', desde)

  const { data: sessoes } = await querySessoes

  const exerciciosFeitas = (sessoes ?? []).reduce((s, x) => s + (x.questoes_feitas ?? 0), 0)
  const exerciciosAcertos = (sessoes ?? []).reduce((s, x) => s + (x.questoes_acertos ?? 0), 0)

  let querySimulados = supabaseAdmin.from('question_attempts').select('acertou, mock_exam_id').eq('user_id', userId).not('mock_exam_id', 'is', null)
  if (desde) querySimulados = querySimulados.gte('criado_em', desde)

  const { data: tentativas } = await querySimulados

  const simuladosFeitas = (tentativas ?? []).length
  const simuladosAcertos = (tentativas ?? []).filter((t) => t.acertou).length

  return {
    exercicios: { total: exerciciosFeitas, acertos: exerciciosAcertos },
    simulados: { total: simuladosFeitas, acertos: simuladosAcertos },
    geral: {
      total: exerciciosFeitas + simuladosFeitas,
      acertos: exerciciosAcertos + simuladosAcertos,
      percentualAcerto:
        exerciciosFeitas + simuladosFeitas > 0
          ? Math.round(((exerciciosAcertos + simuladosAcertos) / (exerciciosFeitas + simuladosFeitas)) * 100)
          : null,
    },
  }
}
