import { supabaseAdmin } from '../config/supabaseClient.js'

// Ranking de simulados entre usuários do MESMO concurso-alvo.
//
// Privacidade: roda com service_role (agrega vários usuários), mas expõe só o primeiro
// nome, a nota e o tempo — nunca e-mail, respostas ou dados sensíveis. Cada usuário
// entra com o seu MELHOR resultado (maior nota; menor tempo como desempate), para o
// ranking refletir desempenho, não volume de tentativas.
//
// Como mock_results não tem target_exam_id direto, resolvemos via mock_exams.

function primeiroNome(nomeCompleto) {
  if (!nomeCompleto) return 'Concurseiro'
  return nomeCompleto.trim().split(/\s+/)[0]
}

export async function calcularRanking(targetExamId, usuarioId, limite = 20) {
  // 1) simulados (mock_exams) deste concurso.
  const { data: exams } = await supabaseAdmin
    .from('mock_exams')
    .select('id, user_id')
    .eq('target_exam_id', targetExamId)
  if (!exams || exams.length === 0) return { ranking: [], minhaPosicao: null, totalParticipantes: 0 }

  const examIds = exams.map((e) => e.id)

  // 2) resultados desses simulados.
  const { data: resultados } = await supabaseAdmin
    .from('mock_results')
    .select('user_id, nota, tempo_total_segundos, total_questoes, criado_em')
    .in('mock_exam_id', examIds)
  if (!resultados || resultados.length === 0) return { ranking: [], minhaPosicao: null, totalParticipantes: 0 }

  // 3) melhor resultado por usuário (nota desc, tempo asc).
  const melhorPorUsuario = new Map()
  for (const r of resultados) {
    const atual = melhorPorUsuario.get(r.user_id)
    const melhor =
      !atual ||
      r.nota > atual.nota ||
      (r.nota === atual.nota && (r.tempo_total_segundos ?? Infinity) < (atual.tempo_total_segundos ?? Infinity))
    if (melhor) melhorPorUsuario.set(r.user_id, r)
  }

  // 4) nomes (primeiro nome) dos participantes.
  const userIds = [...melhorPorUsuario.keys()]
  const { data: perfis } = await supabaseAdmin.from('profiles').select('id, nome_completo').in('id', userIds)
  const nomePorId = Object.fromEntries((perfis ?? []).map((p) => [p.id, primeiroNome(p.nome_completo)]))

  // 5) ordena e monta o ranking.
  const ordenado = [...melhorPorUsuario.values()].sort(
    (a, b) => b.nota - a.nota || (a.tempo_total_segundos ?? Infinity) - (b.tempo_total_segundos ?? Infinity),
  )

  const ranking = ordenado.slice(0, limite).map((r, i) => ({
    posicao: i + 1,
    nome: nomePorId[r.user_id] ?? 'Concurseiro',
    nota: r.nota,
    tempoTotalSegundos: r.tempo_total_segundos,
    totalQuestoes: r.total_questoes,
    souEu: r.user_id === usuarioId,
  }))

  const minhaPosicao = ordenado.findIndex((r) => r.user_id === usuarioId)

  return {
    ranking,
    minhaPosicao: minhaPosicao >= 0 ? minhaPosicao + 1 : null,
    totalParticipantes: ordenado.length,
  }
}
