import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'
import { recalcularClassificacaoDesempenho } from '../services/analiseDesempenho.js'
import { creditarQuestoesCertas, creditarSimuladoConcluido } from '../services/vPoints.js'
import { planejarRegistroErros } from '../services/registroErros.js'

const CUSTO_CREDITOS_POR_QUESTAO = 1

// Normaliza texto pra comparação tolerante (acento, caixa, espaço) — o "assunto"/
// "disciplina" que a IA devolve no JSON gerado raramente bate por igualdade exata de
// string com o nome cadastrado no syllabus (ex: "Álgebra" vs "algebra "), o que fazia
// syllabus_item_id/disciplina saírem sempre null e o Caderno de Erros mostrar "Sem
// disciplina" mesmo quando a matéria real era conhecida.
function normalizarTexto(texto) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

function montarPromptGeracao({ quantidade, dificuldade, banca, orgao, listaAssuntos }) {
  return `Gere ${quantidade} questões de múltipla escolha (estilo banca ${banca || 'genérica'}, concurso ${orgao || 'concurso público'}),
nível ${dificuldade}, cobrindo exclusivamente os assuntos: ${listaAssuntos.join(', ')}.
Responda em JSON no formato: { "questoes": [{ "enunciado", "alternativas": ["a","b","c","d","e"], "correta": "b",
"disciplina", "assunto", "justificativa" }] }
Questões originais — nunca reproduza questões reais de provas anteriores.`
}

// Busca os assuntos elegíveis conforme o modo escolhido (item 4 do prompt de correção):
// "por dificuldade" usa os assuntos das disciplinas escolhidas; "só conteúdo estudado"
// filtra syllabus_items com status != 'nao_iniciado'.
async function buscarAssuntosElegiveis(userId, targetExamId, { modo, disciplinaIds }) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return []

  let query = supabaseAdmin
    .from('syllabus_subjects')
    .select('id, nome, syllabus_items(id, assunto, subassunto, estado)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  if (Array.isArray(disciplinaIds) && disciplinaIds.length > 0) {
    query = query.in('id', disciplinaIds)
  }

  const { data: materias } = await query

  return (materias ?? []).flatMap((m) =>
    (m.syllabus_items ?? [])
      .filter((item) => (modo === 'conteudo_estudado' ? item.estado !== 'nao_iniciado' : true))
      .map((item) => ({
        syllabusItemId: item.id,
        syllabusSubjectId: m.id,
        disciplina: m.nome,
        assunto: item.subassunto ? `${item.assunto} — ${item.subassunto}` : item.assunto,
      })),
  )
}

// POST /simulados/gerar — dois modos: "dificuldade" (params.dificuldade + disciplinaIds)
// e "conteudo_estudado" (ignora dificuldade, filtra só o que já foi tocado no edital).
export async function gerarSimulado(req, res) {
  const { targetExamId, modo, disciplinaIds, quantidade = 20, dificuldade = 'medio', tempoMinutos = 60 } = req.body

  if (!targetExamId || !modo) return res.status(400).json({ erro: 'targetExamId e modo são obrigatórios.' })
  if (!['dificuldade', 'conteudo_estudado'].includes(modo)) {
    return res.status(400).json({ erro: 'modo deve ser "dificuldade" ou "conteudo_estudado".' })
  }

  const assuntosElegiveis = await buscarAssuntosElegiveis(req.usuario.id, targetExamId, { modo, disciplinaIds })

  if (assuntosElegiveis.length === 0) {
    return res.status(422).json({
      erro:
        modo === 'conteudo_estudado'
          ? 'Você ainda não marcou nenhum assunto como iniciado no edital — não há conteúdo estudado para gerar o simulado.'
          : 'As disciplinas selecionadas ainda não têm assuntos cadastrados no Edital. Abra a aba Edital e confira se cada disciplina tem assuntos listados dentro dela (ex: Matemática → Álgebra, Geometria...) — se estiver vazia, refaça o upload do PDF ou adicione os assuntos manualmente.',
    })
  }

  const { data: concurso } = await supabaseAdmin
    .from('target_exams')
    .select('banca, orgao')
    .eq('id', targetExamId)
    .eq('user_id', req.usuario.id)
    .maybeSingle()

  try {
    await debitarCreditos(req.usuario.id, quantidade * CUSTO_CREDITOS_POR_QUESTAO)

    const nomesAssuntos = [...new Set(assuntosElegiveis.map((a) => a.assunto))]
    const prompt = montarPromptGeracao({
      quantidade,
      dificuldade,
      banca: concurso?.banca,
      orgao: concurso?.orgao,
      listaAssuntos: nomesAssuntos,
    })

    const { json } = await chamarIaJson({ prompt })
    const questoesGeradas = json.questoes ?? []

    if (questoesGeradas.length === 0) {
      return res.status(502).json({ erro: 'A IA não retornou questões válidas. Tente novamente.' })
    }

    // Associa cada questão gerada ao syllabus_item pelo nome do assunto — comparação
    // normalizada (sem acento/caixa/espaço) porque a IA raramente devolve o texto
    // IDÊNTICO ao cadastrado no syllabus. Se nem normalizado bater, cai pro fallback de
    // disciplina (ao menos a matéria fica correta, evitando "Sem disciplina" à toa).
    const itemPorAssuntoNormalizado = Object.fromEntries(
      assuntosElegiveis.map((a) => [normalizarTexto(a.assunto), { syllabusItemId: a.syllabusItemId, syllabusSubjectId: a.syllabusSubjectId }]),
    )
    const subjectIdPorDisciplinaNormalizada = Object.fromEntries(
      assuntosElegiveis.map((a) => [normalizarTexto(a.disciplina), a.syllabusSubjectId]),
    )

    const linhasQuestoes = questoesGeradas.map((q) => {
      const matchAssunto = itemPorAssuntoNormalizado[normalizarTexto(q.assunto)]
      const syllabusSubjectId = matchAssunto?.syllabusSubjectId ?? subjectIdPorDisciplinaNormalizada[normalizarTexto(q.disciplina)] ?? null

      return {
        user_id: req.usuario.id,
        syllabus_item_id: matchAssunto?.syllabusItemId ?? null,
        syllabus_subject_id: syllabusSubjectId,
        enunciado: q.enunciado,
        alternativas: q.alternativas,
        resposta_correta: q.correta,
        justificativa: q.justificativa ?? null,
        banca: concurso?.banca ?? null,
        dificuldade,
        origem: 'ia_gerada',
      }
    })

    const { data: questoesSalvas, error: erroQuestoes } = await supabaseAdmin
      .from('questions')
      .insert(linhasQuestoes)
      .select()

    if (erroQuestoes) return res.status(500).json({ erro: erroQuestoes.message })

    const { data: simulado, error: erroSimulado } = await supabaseAdmin
      .from('mock_exams')
      .insert({
        user_id: req.usuario.id,
        target_exam_id: targetExamId,
        nome: `Simulado ${modo === 'conteudo_estudado' ? 'de conteúdo estudado' : dificuldade} — ${new Date().toLocaleDateString('pt-BR')}`,
        tipo: 'gerado_sistema',
        modo: modo === 'conteudo_estudado' ? 'somente_estudado' : 'livre',
      })
      .select()
      .single()

    if (erroSimulado) return res.status(500).json({ erro: erroSimulado.message })

    const linhasVinculo = questoesSalvas.map((q, ordem) => ({
      user_id: req.usuario.id,
      mock_exam_id: simulado.id,
      question_id: q.id,
      ordem,
    }))
    await supabaseAdmin.from('mock_exam_questions').insert(linhasVinculo)

    res.status(201).json({ simulado, questoes: questoesSalvas, tempoMinutos })
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[gerarSimulado]', erro)
    res.status(500).json({ erro: 'Falha ao gerar o simulado.' })
  }
}

// POST /simulados/:id/responder — grava as respostas do usuário questão a questão,
// calcula o resultado agregado e dispara o recálculo de classificação forte/fraco/atenção.
export async function responderSimulado(req, res) {
  // registrarErros (sessão com correção imediata): as erradas vão sozinhas para o Caderno de
  // Erros e o assunto ganha revisão para amanhã (services/registroErros.js).
  const { respostas, targetExamId, tempoTotalSegundos, registrarErros = false } = req.body // [{ questionId, respostaDada, tempoGastoSegundos }]
  if (!Array.isArray(respostas) || respostas.length === 0) {
    return res.status(400).json({ erro: 'respostas é obrigatório.' })
  }

  const questionIds = respostas.map((r) => r.questionId)
  const { data: questoes } = await supabaseAdmin
    .from('questions')
    .select('id, enunciado, alternativas, resposta_correta, justificativa, syllabus_item_id, syllabus_subject_id, banca')
    .in('id', questionIds)
  const questaoPorId = Object.fromEntries((questoes ?? []).map((q) => [q.id, q]))

  const itemIds = [...new Set((questoes ?? []).map((q) => q.syllabus_item_id).filter(Boolean))]
  let disciplinaPorItemId = {}
  if (itemIds.length > 0) {
    const { data: itens } = await supabaseAdmin
      .from('syllabus_items')
      .select('id, assunto, subassunto, syllabus_subjects(nome)')
      .in('id', itemIds)
    disciplinaPorItemId = Object.fromEntries(
      (itens ?? []).map((i) => [i.id, { disciplina: i.syllabus_subjects?.nome ?? null, assunto: i.assunto, subassunto: i.subassunto }]),
    )
  }

  // Fallback quando a questão só tem syllabus_subject_id (o assunto específico da IA
  // não bateu, mas a matéria bateu) — evita "Sem disciplina" quando dá pra saber ao
  // menos a matéria correta.
  const subjectIds = [...new Set((questoes ?? []).map((q) => q.syllabus_subject_id).filter(Boolean))]
  let disciplinaPorSubjectId = {}
  if (subjectIds.length > 0) {
    const { data: materias } = await supabaseAdmin.from('syllabus_subjects').select('id, nome').in('id', subjectIds)
    disciplinaPorSubjectId = Object.fromEntries((materias ?? []).map((m) => [m.id, m.nome]))
  }

  const linhasAttempts = respostas.map((r) => ({
    user_id: req.usuario.id,
    question_id: r.questionId,
    mock_exam_id: req.params.id,
    resposta_dada: r.respostaDada,
    acertou: r.respostaDada === questaoPorId[r.questionId]?.resposta_correta,
    tempo_gasto_segundos: r.tempoGastoSegundos ?? null,
  }))

  const { data: attemptsSalvos, error: erroAttempts } = await supabaseAdmin
    .from('question_attempts')
    .insert(linhasAttempts)
    .select()
  if (erroAttempts) return res.status(500).json({ erro: erroAttempts.message })

  const totalAcertos = linhasAttempts.filter((a) => a.acertou).length
  const nota = Number(((totalAcertos / respostas.length) * 100).toFixed(2))

  const { data: resultado, error: erroResultado } = await supabaseAdmin
    .from('mock_results')
    .insert({
      user_id: req.usuario.id,
      mock_exam_id: req.params.id,
      total_questoes: respostas.length,
      total_acertos: totalAcertos,
      nota,
      tempo_total_segundos: tempoTotalSegundos ?? null,
    })
    .select()
    .single()

  if (erroResultado) return res.status(500).json({ erro: erroResultado.message })

  if (targetExamId) {
    await recalcularClassificacaoDesempenho(req.usuario.id, targetExamId)
  }

  // V-Points: pontos pelas questões certas + bônus fixo por concluir o simulado inteiro.
  if (totalAcertos > 0) {
    await creditarQuestoesCertas(req.usuario.id, totalAcertos, req.params.id)
  }
  await creditarSimuladoConcluido(req.usuario.id, req.params.id)

  // Detalhe por questão para a tela de resultado (revisão de acertos/erros + envio ao
  // Caderno de Erros): junta a questão, a resposta dada e o contexto de disciplina/assunto.
  const detalheQuestoes = linhasAttempts.map((attempt, i) => {
    const questao = questaoPorId[attempt.question_id]
    const contexto = disciplinaPorItemId[questao?.syllabus_item_id] ?? {
      disciplina: disciplinaPorSubjectId[questao?.syllabus_subject_id] ?? null,
    }
    return {
      questionAttemptId: attemptsSalvos?.[i]?.id ?? null,
      questionId: attempt.question_id,
      enunciado: questao?.enunciado ?? null,
      alternativas: questao?.alternativas ?? [],
      respostaDada: attempt.resposta_dada,
      respostaCorreta: questao?.resposta_correta ?? null,
      acertou: attempt.acertou,
      justificativa: questao?.justificativa ?? null,
      disciplina: contexto.disciplina ?? null,
      assunto: contexto.assunto ?? null,
      subassunto: contexto.subassunto ?? null,
    }
  })

  let registro = null
  if (registrarErros) {
    registro = await registrarErrosDaSessao(
      req.usuario.id,
      detalheQuestoes.map((d) => ({
        ...d,
        syllabusItemId: questaoPorId[d.questionId]?.syllabus_item_id ?? null,
        banca: questaoPorId[d.questionId]?.banca ?? null,
      })),
    )
  }

  res.status(201).json({ resultado, totalAcertos, totalQuestoes: respostas.length, nota, questoes: detalheQuestoes, registro })
}

// Grava no Caderno de Erros e agenda as revisões dos erros da sessão. Falha aqui não
// derruba o resultado (já salvo): devolve null e o aluno ainda pode adicionar à mão.
async function registrarErrosDaSessao(userId, questoes) {
  try {
    const itemIds = [...new Set(questoes.map((q) => q.syllabusItemId).filter(Boolean))]
    let pendentes = new Set()
    if (itemIds.length > 0) {
      const { data } = await supabaseAdmin
        .from('reviews')
        .select('syllabus_item_id')
        .eq('user_id', userId)
        .eq('concluida', false)
        .in('syllabus_item_id', itemIds)
      pendentes = new Set((data ?? []).map((r) => r.syllabus_item_id))
    }

    const hoje = new Date().toISOString().slice(0, 10)
    const { entradasCaderno, revisoes, dataRevisao } = planejarRegistroErros(questoes, pendentes, hoje)

    if (entradasCaderno.length > 0) {
      const { error } = await supabaseAdmin.from('error_notebook').insert(entradasCaderno.map((e) => ({ ...e, user_id: userId })))
      if (error) throw error
    }
    if (revisoes.length > 0) {
      const { error } = await supabaseAdmin.from('reviews').insert(revisoes.map((r) => ({ ...r, user_id: userId })))
      if (error) throw error
    }
    return { errosNoCaderno: entradasCaderno.length, revisoesAgendadas: revisoes.length, dataRevisao }
  } catch (erro) {
    console.error('[registrarErrosDaSessao]', erro)
    return null
  }
}

// POST /mock-exams/:id/conferir — correção imediata de UMA questão, durante a sessão.
// Só confere questões vinculadas a um simulado do próprio aluno. Não grava nada: o
// registro oficial (tentativas, nota, V-Points) continua sendo feito em /responder.
export async function conferirQuestao(req, res) {
  const { questionId, respostaDada } = req.body
  if (!questionId || !respostaDada) return res.status(400).json({ erro: 'questionId e respostaDada são obrigatórios.' })

  const { data: vinculo } = await supabaseAdmin
    .from('mock_exam_questions')
    .select('question_id')
    .eq('user_id', req.usuario.id)
    .eq('mock_exam_id', req.params.id)
    .eq('question_id', questionId)
    .maybeSingle()
  if (!vinculo) return res.status(404).json({ erro: 'Questão não encontrada neste simulado.' })

  const { data: questao, error } = await supabaseAdmin
    .from('questions')
    .select('resposta_correta, justificativa')
    .eq('id', questionId)
    .single()
  if (error || !questao?.resposta_correta) return res.status(422).json({ erro: 'Esta questão está sem gabarito.' })

  res.json({
    acertou: respostaDada === questao.resposta_correta,
    respostaCorreta: questao.resposta_correta,
    justificativa: questao.justificativa ?? null,
  })
}

// GET /mock-exams/:id/detalhe — mesmo formato de detalhe por questão que
// responderSimulado devolve na hora, mas reconstruído a partir do que já foi
// persistido (question_attempts.mock_exam_id, migração 010) — corrige o bug de
// histórico de simulados só mostrar nota/data, nunca o que foi respondido.
export async function obterDetalheSimulado(req, res) {
  const mockExamId = req.params.id

  const { data: attempts } = await supabaseAdmin
    .from('question_attempts')
    .select('id, question_id, resposta_dada, acertou, criado_em')
    .eq('user_id', req.usuario.id)
    .eq('mock_exam_id', mockExamId)
    .order('criado_em', { ascending: true })

  if (!attempts || attempts.length === 0) {
    return res.status(404).json({ erro: 'Nenhum detalhe encontrado para este simulado (pode ser um registro manual, sem questões).' })
  }

  const questionIds = attempts.map((a) => a.question_id)
  const { data: questoes } = await supabaseAdmin
    .from('questions')
    .select('id, enunciado, alternativas, resposta_correta, justificativa, syllabus_item_id, syllabus_subject_id, banca')
    .in('id', questionIds)
  const questaoPorId = Object.fromEntries((questoes ?? []).map((q) => [q.id, q]))

  const itemIds = [...new Set((questoes ?? []).map((q) => q.syllabus_item_id).filter(Boolean))]
  let disciplinaPorItemId = {}
  if (itemIds.length > 0) {
    const { data: itens } = await supabaseAdmin
      .from('syllabus_items')
      .select('id, assunto, subassunto, syllabus_subjects(nome)')
      .in('id', itemIds)
    disciplinaPorItemId = Object.fromEntries(
      (itens ?? []).map((i) => [i.id, { disciplina: i.syllabus_subjects?.nome ?? null, assunto: i.assunto, subassunto: i.subassunto }]),
    )
  }

  const subjectIds = [...new Set((questoes ?? []).map((q) => q.syllabus_subject_id).filter(Boolean))]
  let disciplinaPorSubjectId = {}
  if (subjectIds.length > 0) {
    const { data: materias } = await supabaseAdmin.from('syllabus_subjects').select('id, nome').in('id', subjectIds)
    disciplinaPorSubjectId = Object.fromEntries((materias ?? []).map((m) => [m.id, m.nome]))
  }

  const questoesDetalhadas = attempts.map((attempt) => {
    const questao = questaoPorId[attempt.question_id]
    const contexto = disciplinaPorItemId[questao?.syllabus_item_id] ?? {
      disciplina: disciplinaPorSubjectId[questao?.syllabus_subject_id] ?? null,
    }
    return {
      questionAttemptId: attempt.id,
      questionId: attempt.question_id,
      enunciado: questao?.enunciado ?? null,
      alternativas: questao?.alternativas ?? [],
      respostaDada: attempt.resposta_dada,
      respostaCorreta: questao?.resposta_correta ?? null,
      acertou: attempt.acertou,
      justificativa: questao?.justificativa ?? null,
      disciplina: contexto.disciplina ?? null,
      assunto: contexto.assunto ?? null,
      subassunto: contexto.subassunto ?? null,
    }
  })

  res.json({ questoes: questoesDetalhadas })
}
