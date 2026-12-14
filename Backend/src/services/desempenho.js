import { supabaseAdmin } from '../config/supabaseClient.js'

function inicioDoPeriodo(periodo) {
  const dias = { '7d': 7, '30d': 30, '90d': 90 }[periodo] ?? null
  if (!dias) return null // 'tudo'
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString()
}

// Ids de syllabus_item que pertencem ao concurso informado — usado pra filtrar
// study_sessions (que só guardam syllabus_item_id, não target_exam_id direto).
async function itemIdsDoConcurso(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return []

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('syllabus_items(id)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  return (materias ?? []).flatMap((m) => (m.syllabus_items ?? []).map((i) => i.id))
}

// Item 2 do prompt de correção + pedido do usuário de detalhar tudo por concurso:
// métricas de desempenho por horas estudadas (study_sessions) e por simulados
// (mock_exams/mock_results/question_attempts), sempre filtradas por targetExamId
// quando informado — sem filtro, mistura dados de todos os concursos do usuário.
export async function calcularDesempenho(userId, periodo, targetExamId) {
  const desde = inicioDoPeriodo(periodo)

  const itemIdsConcurso = targetExamId ? await itemIdsDoConcurso(userId, targetExamId) : null

  let query = supabaseAdmin
    .from('study_sessions')
    .select('iniciado_em, duracao_liquida_segundos, questoes_feitas, questoes_acertos, syllabus_item_id, tecnica')
    .eq('user_id', userId)
    .not('finalizado_em', 'is', null)
    .order('iniciado_em', { ascending: true })

  if (desde) query = query.gte('iniciado_em', desde)
  if (itemIdsConcurso) {
    if (itemIdsConcurso.length === 0) query = query.eq('syllabus_item_id', '00000000-0000-0000-0000-000000000000')
    else query = query.in('syllabus_item_id', itemIdsConcurso)
  }

  const { data: sessoesTodas } = await query
  const sessoes = sessoesTodas ?? []

  const simulados = await calcularDesempenhoSimulados(userId, targetExamId, desde)

  if (sessoes.length === 0 && simulados.semDados) {
    return {
      horasPorDia: [],
      horasPorDisciplina: [],
      planejadoXRealizado: [],
      questoesPorHora: [],
      eficienciaPorTecnica: [],
      simulados,
      semDados: true,
    }
  }

  // --- horas líquidas por dia ---
  const porDia = {}
  for (const s of sessoes) {
    const dia = s.iniciado_em.slice(0, 10)
    porDia[dia] = (porDia[dia] ?? 0) + s.duracao_liquida_segundos
  }
  const horasPorDia = Object.entries(porDia)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, segundos]) => ({ data, horas: Number((segundos / 3600).toFixed(2)) }))

  // --- horas por disciplina ---
  const itemIdsSessoes = [...new Set(sessoes.map((s) => s.syllabus_item_id).filter(Boolean))]
  let nomeDisciplinaPorItem = {}
  if (itemIdsSessoes.length > 0) {
    const { data: itens } = await supabaseAdmin
      .from('syllabus_items')
      .select('id, syllabus_subject_id, syllabus_subjects(nome)')
      .in('id', itemIdsSessoes)
    for (const i of itens ?? []) {
      nomeDisciplinaPorItem[i.id] = i.syllabus_subjects?.nome ?? 'Sem disciplina'
    }
  }

  const segundosPorDisciplina = {}
  for (const s of sessoes) {
    const disciplina = nomeDisciplinaPorItem[s.syllabus_item_id] ?? 'Sem disciplina'
    segundosPorDisciplina[disciplina] = (segundosPorDisciplina[disciplina] ?? 0) + s.duracao_liquida_segundos
  }
  const horasPorDisciplina = Object.entries(segundosPorDisciplina)
    .map(([disciplina, segundos]) => ({ disciplina, horas: Number((segundos / 3600).toFixed(2)) }))
    .sort((a, b) => b.horas - a.horas)

  // --- planejado x realizado por semana ---
  function inicioSemana(dataIso) {
    const d = new Date(dataIso)
    const diaSemana = d.getDay()
    d.setDate(d.getDate() - diaSemana)
    return d.toISOString().slice(0, 10)
  }

  const realizadoPorSemana = {}
  for (const s of sessoes) {
    const semana = inicioSemana(s.iniciado_em)
    realizadoPorSemana[semana] = (realizadoPorSemana[semana] ?? 0) + s.duracao_liquida_segundos / 3600
  }

  let queryPlanejados = supabaseAdmin.from('study_plan_items').select('duracao_minutos, criado_em, study_plans!inner(target_exam_id)').eq('user_id', userId)
  if (targetExamId) queryPlanejados = queryPlanejados.eq('study_plans.target_exam_id', targetExamId)
  const { data: planejados } = await queryPlanejados

  const planejadoPorSemana = {}
  for (const p of planejados ?? []) {
    const semana = inicioSemana(p.criado_em)
    planejadoPorSemana[semana] = (planejadoPorSemana[semana] ?? 0) + p.duracao_minutos / 60
  }

  const todasSemanas = [...new Set([...Object.keys(realizadoPorSemana), ...Object.keys(planejadoPorSemana)])].sort()
  const planejadoXRealizado = todasSemanas.map((semana) => ({
    semana,
    planejado: Number((planejadoPorSemana[semana] ?? 0).toFixed(1)),
    realizado: Number((realizadoPorSemana[semana] ?? 0).toFixed(1)),
  }))

  // --- questões/hora e taxa de acerto ao longo do tempo ---
  const comQuestoes = sessoes.filter((s) => s.questoes_feitas > 0)
  const porDiaQuestoes = {}
  for (const s of comQuestoes) {
    const dia = s.iniciado_em.slice(0, 10)
    if (!porDiaQuestoes[dia]) porDiaQuestoes[dia] = { questoes: 0, acertos: 0, segundos: 0 }
    porDiaQuestoes[dia].questoes += s.questoes_feitas
    porDiaQuestoes[dia].acertos += s.questoes_acertos ?? 0
    porDiaQuestoes[dia].segundos += s.duracao_liquida_segundos
  }
  const questoesPorHora = Object.entries(porDiaQuestoes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, v]) => ({
      data,
      questoesPorHora: v.segundos > 0 ? Number((v.questoes / (v.segundos / 3600)).toFixed(1)) : 0,
      taxaAcerto: v.questoes > 0 ? Math.round((v.acertos / v.questoes) * 100) : 0,
    }))

  // --- eficiência por técnica de estudo (Pomodoro x Livre x 52/17 x Timeboxing) ---
  const porTecnica = {}
  for (const s of sessoes) {
    const tecnica = s.tecnica ?? 'nao_informada'
    if (!porTecnica[tecnica]) porTecnica[tecnica] = { segundos: 0, questoes: 0, acertos: 0, sessoes: 0 }
    porTecnica[tecnica].segundos += s.duracao_liquida_segundos
    porTecnica[tecnica].questoes += s.questoes_feitas ?? 0
    porTecnica[tecnica].acertos += s.questoes_acertos ?? 0
    porTecnica[tecnica].sessoes += 1
  }
  const eficienciaPorTecnica = Object.entries(porTecnica)
    .map(([tecnica, v]) => ({
      tecnica,
      sessoes: v.sessoes,
      horas: Number((v.segundos / 3600).toFixed(1)),
      questoesPorHora: v.segundos > 0 ? Number((v.questoes / (v.segundos / 3600)).toFixed(1)) : 0,
      taxaAcerto: v.questoes > 0 ? Math.round((v.acertos / v.questoes) * 100) : null,
    }))
    .sort((a, b) => b.horas - a.horas)

  return { horasPorDia, horasPorDisciplina, planejadoXRealizado, questoesPorHora, eficienciaPorTecnica, simulados, semDados: false }
}

// Histórico + média + nota por matéria dos simulados — só simulados gerados por IA
// (tipo 'gerado_sistema') têm granularidade por questão/assunto via question_attempts;
// simulados de registro manual ('registro_externo') entram só no histórico/média geral.
async function calcularDesempenhoSimulados(userId, targetExamId, desde) {
  let query = supabaseAdmin
    .from('mock_exams')
    .select('id, nome, tipo, data_realizado, criado_em, mock_results(total_questoes, total_acertos, nota)')
    .eq('user_id', userId)
    .order('data_realizado', { ascending: true })

  if (targetExamId) query = query.eq('target_exam_id', targetExamId)
  if (desde) query = query.gte('criado_em', desde)

  const { data: simuladosBrutos } = await query
  const simulados = (simuladosBrutos ?? []).filter((s) => s.mock_results?.length > 0)

  if (simulados.length === 0) {
    return { historico: [], mediaGeral: 0, totalSimulados: 0, notaPorMateria: [], notaPorBanca: [], semDados: true }
  }

  const historico = simulados.map((s) => ({
    id: s.id,
    nome: s.nome,
    data: s.data_realizado,
    nota: s.mock_results[0].nota,
    totalAcertos: s.mock_results[0].total_acertos,
    totalQuestoes: s.mock_results[0].total_questoes,
  }))

  const mediaGeral = Number((historico.reduce((soma, s) => soma + s.nota, 0) / historico.length).toFixed(1))

  // nota por matéria: só dá pra calcular pros simulados gerados por IA, via
  // question_attempts -> questions.syllabus_item_id -> syllabus_subjects
  const idsGeradosSistema = simulados.filter((s) => s.tipo === 'gerado_sistema').map((s) => s.id)
  let notaPorMateria = []
  let notaPorBanca = []
  if (idsGeradosSistema.length > 0) {
    const { data: vinculos } = await supabaseAdmin
      .from('mock_exam_questions')
      .select('mock_exam_id, question_id')
      .in('mock_exam_id', idsGeradosSistema)

    const questionIds = [...new Set((vinculos ?? []).map((v) => v.question_id))]
    if (questionIds.length > 0) {
      const { data: questoes } = await supabaseAdmin
        .from('questions')
        .select('id, banca, disciplina, syllabus_item_id, syllabus_items(syllabus_subject_id, syllabus_subjects(nome))')
        .in('id', questionIds)
      // Matéria: a do edital do aluno; para questão de prova real sem vínculo com o
      // edital, a disciplina registrada na própria questão.
      const infoPorQuestao = Object.fromEntries(
        (questoes ?? []).map((q) => [
          q.id,
          { disciplina: q.syllabus_items?.syllabus_subjects?.nome ?? q.disciplina ?? null, banca: q.banca ?? null },
        ]),
      )

      const { data: tentativas } = await supabaseAdmin
        .from('question_attempts')
        .select('question_id, acertou')
        .eq('user_id', userId)
        .in('question_id', questionIds)

      notaPorMateria = agruparAcertos(tentativas ?? [], infoPorQuestao, 'disciplina')
      notaPorBanca = agruparAcertos(tentativas ?? [], infoPorQuestao, 'banca')
    }
  }

  return { historico, mediaGeral, totalSimulados: historico.length, notaPorMateria, notaPorBanca, semDados: false }
}

// Taxa de acerto agrupada por um campo da questão ('disciplina' ou 'banca'), da pior
// para a melhor. Tentativas sem esse dado ficam de fora. A chave de saída mantém o
// nome antigo `disciplina` para o agrupamento por matéria (usado pelo PDF e gráficos).
export function agruparAcertos(tentativas, infoPorQuestao, campo) {
  const grupos = {}
  for (const t of tentativas) {
    const chave = infoPorQuestao[t.question_id]?.[campo]
    if (!chave) continue
    if (!grupos[chave]) grupos[chave] = { total: 0, acertos: 0 }
    grupos[chave].total += 1
    if (t.acertou) grupos[chave].acertos += 1
  }
  return Object.entries(grupos)
    .map(([nome, v]) => ({
      [campo]: nome,
      totalQuestoes: v.total,
      totalAcertos: v.acertos,
      percentualAcerto: Math.round((v.acertos / v.total) * 100),
    }))
    .sort((a, b) => a.percentualAcerto - b.percentualAcerto)
}
