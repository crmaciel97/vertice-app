import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'
import { calcularProximaRevisaoSM2 } from '../services/sm2.js'
import { creditarRevisaoConcluida } from '../services/vPoints.js'
import { extrairTextoPdf } from '../services/extrairTextoPdf.js'

const CUSTO_CREDITOS_POR_FLASHCARD = 1

// Se o usuário anexar PDFs de provas anteriores, o texto extraído entra como fonte
// PRIORITÁRIA (mesmo padrão RAG simples usado em verticeIaController.incidenciaProvas) —
// os flashcards passam a refletir o jeito real que a banca formula a pergunta, não só
// o nome da banca como "estilo" solto.
function montarPrompt({ quantidade, nomesAssuntos, banca, textoProvasAnteriores }) {
  const baseEstilo = textoProvasAnteriores
    ? `Use PRIORITARIAMENTE o texto de provas anteriores reais abaixo como referência de COMO essa banca formula perguntas, que nível de detalhe cobra e que pegadinhas usa — espelhe esse estilo nos flashcards gerados, antes de recorrer ao seu conhecimento geral sobre a banca ${banca || 'genérica'}:\n"""${textoProvasAnteriores.slice(0, 30000)}"""\n\n`
    : ''

  return `${baseEstilo}Gere ${quantidade} flashcards de estudo (estilo banca ${banca || 'genérica'} de concurso público) cobrindo os assuntos: ${nomesAssuntos.join(', ')}.

Cada flashcard tem uma FRENTE (pergunta curta e direta, ou um termo/conceito a definir) e um VERSO (resposta objetiva, sem enrolação — o que cairia numa prova). Priorize fatos, definições, prazos, exceções, pegadinhas comuns da banca e o tipo de detalhe que costuma ser cobrado em questões de múltipla escolha.${textoProvasAnteriores ? ' Quando possível, formule a FRENTE no mesmo estilo das questões reais anexadas (comando, pegadinha, nível de detalhe).' : ''}

Responda em JSON no formato: { "flashcards": [{ "frente": "...", "verso": "...", "assunto": "..." }] }
O campo "assunto" deve ser EXATAMENTE um dos assuntos listados acima, pra eu conseguir associar de volta.
Responda SOMENTE com o JSON.`
}

function normalizarTexto(texto) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

// POST /flashcards/gerar — gera flashcards por IA pra um concurso + matérias
// selecionadas (reaproveita o mesmo padrão de seleção de assuntos que simuladosIaController
// usa pra gerar questões, pra manter consistência entre as duas features).
export async function gerarFlashcards(req, res) {
  const { targetExamId } = req.body
  const quantidade = Number(req.body.quantidade) || 10
  // Com upload de PDF o corpo vem como multipart/form-data — disciplinaIds pode chegar
  // como array, string única ou JSON serializado, dependendo de como o form foi montado.
  let disciplinaIds = req.body.disciplinaIds
  if (typeof disciplinaIds === 'string') {
    try {
      disciplinaIds = JSON.parse(disciplinaIds)
    } catch {
      disciplinaIds = [disciplinaIds]
    }
  }
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return res.status(422).json({ erro: 'Cadastre o edital deste concurso antes de gerar flashcards.' })

  let query = supabaseAdmin
    .from('syllabus_subjects')
    .select('id, nome, syllabus_items(id, assunto, subassunto)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', req.usuario.id)

  if (Array.isArray(disciplinaIds) && disciplinaIds.length > 0) query = query.in('id', disciplinaIds)

  const { data: materias } = await query

  const assuntosElegiveis = (materias ?? []).flatMap((m) =>
    (m.syllabus_items ?? []).map((item) => ({
      syllabusItemId: item.id,
      syllabusSubjectId: m.id,
      texto: item.subassunto ? `${item.assunto} — ${item.subassunto}` : item.assunto,
    })),
  )

  if (assuntosElegiveis.length === 0) {
    return res.status(422).json({ erro: 'As matérias selecionadas ainda não têm assuntos cadastrados no Edital.' })
  }

  const { data: concurso } = await supabaseAdmin.from('target_exams').select('banca').eq('id', targetExamId).maybeSingle()

  try {
    let textoProvasAnteriores = null
    if (req.file) {
      textoProvasAnteriores = await extrairTextoPdf(req.file.buffer)
    }

    await debitarCreditos(req.usuario.id, quantidade * CUSTO_CREDITOS_POR_FLASHCARD)

    const nomesAssuntos = [...new Set(assuntosElegiveis.map((a) => a.texto))]
    const { json } = await chamarIaJson({
      prompt: montarPrompt({ quantidade, nomesAssuntos, banca: concurso?.banca, textoProvasAnteriores }),
      modelo: 'gpt-4o-mini',
    })

    const gerados = json.flashcards ?? []
    if (gerados.length === 0) return res.status(502).json({ erro: 'A IA não retornou flashcards válidos. Tente novamente.' })

    const assuntoPorNomeNormalizado = Object.fromEntries(assuntosElegiveis.map((a) => [normalizarTexto(a.texto), a]))

    const linhas = gerados.map((f) => {
      const match = assuntoPorNomeNormalizado[normalizarTexto(f.assunto)]
      return {
        user_id: req.usuario.id,
        target_exam_id: targetExamId,
        syllabus_subject_id: match?.syllabusSubjectId ?? null,
        syllabus_item_id: match?.syllabusItemId ?? null,
        frente: f.frente,
        verso: f.verso,
        origem: 'ia_gerada',
      }
    })

    const { data: salvos, error } = await supabaseAdmin.from('flashcards').insert(linhas).select()
    if (error) return res.status(500).json({ erro: error.message })

    res.status(201).json({ flashcards: salvos, baseadoEmProvasReais: !!textoProvasAnteriores })
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    if (erro instanceof IaNaoConfiguradaError) return res.status(503).json({ erro: 'IA não configurada no servidor.' })
    console.error('[gerarFlashcards]', erro)
    res.status(500).json({ erro: 'Falha ao gerar flashcards.' })
  }
}

// GET /flashcards?targetExamId=... — todos os cards do concurso, com os due hoje
// (proxima_revisao <= hoje) separados, pra alimentar a tela de revisão.
export async function listarFlashcards(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data, error } = await supabaseAdmin
    .from('flashcards')
    .select('*, syllabus_subjects(nome)')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .order('criado_em', { ascending: false })

  if (error) return res.status(500).json({ erro: error.message })

  const hoje = new Date().toISOString().slice(0, 10)
  res.json({
    paraRevisarHoje: data.filter((f) => f.proxima_revisao <= hoje),
    todos: data,
  })
}

// POST /flashcards — criação MANUAL de um flashcard pelo aluno (frente/verso).
// Entra no mesmo ciclo SM-2 dos gerados por IA (proxima_revisao = hoje por padrão).
export async function criarFlashcard(req, res) {
  const { targetExamId, frente, verso, syllabusSubjectId } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })
  if (!frente?.trim() || !verso?.trim()) return res.status(400).json({ erro: 'frente e verso são obrigatórios.' })

  const { data, error } = await supabaseAdmin
    .from('flashcards')
    .insert({
      user_id: req.usuario.id,
      target_exam_id: targetExamId,
      syllabus_subject_id: syllabusSubjectId ?? null,
      frente: frente.trim(),
      verso: verso.trim(),
      origem: 'usuario',
    })
    .select('*, syllabus_subjects(nome)')
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

// POST /flashcards/:id/revisar — registra o desempenho (0-5, escala SM-2) e recalcula
// a próxima data de revisão via algoritmo real, em vez da tabela fixa usada em reviews.js.
export async function revisarFlashcard(req, res) {
  const { desempenho } = req.body
  if (desempenho === undefined || desempenho < 0 || desempenho > 5) {
    return res.status(400).json({ erro: 'desempenho (0-5) é obrigatório.' })
  }

  const { data: card, error: erroBusca } = await supabaseAdmin
    .from('flashcards')
    .select('ease_factor, repeticoes')
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .single()

  if (erroBusca) return res.status(404).json({ erro: 'Flashcard não encontrado.' })

  const resultado = calcularProximaRevisaoSM2({ easeFactor: Number(card.ease_factor), repeticoes: card.repeticoes, qualidade: desempenho })

  const proximaData = new Date()
  proximaData.setDate(proximaData.getDate() + resultado.intervaloDias)

  const { data: atualizado, error } = await supabaseAdmin
    .from('flashcards')
    .update({
      ease_factor: resultado.easeFactor,
      repeticoes: resultado.repeticoes,
      intervalo_dias: resultado.intervaloDias,
      proxima_revisao: proximaData.toISOString().slice(0, 10),
      ultima_revisao_em: new Date().toISOString(),
    })
    .eq('id', req.params.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })

  await supabaseAdmin.from('flashcard_reviews').insert({
    user_id: req.usuario.id,
    flashcard_id: req.params.id,
    desempenho,
    intervalo_resultante_dias: resultado.intervaloDias,
  })

  if (desempenho >= 3) await creditarRevisaoConcluida(req.usuario.id, req.params.id)

  res.json(atualizado)
}

export async function removerFlashcard(req, res) {
  const { error } = await supabaseAdmin.from('flashcards').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
