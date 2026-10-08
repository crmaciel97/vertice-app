import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'

const CUSTO_CREDITOS_POR_BIZU = 1
const TIPOS_VALIDOS = ['mnemonico', 'formula', 'teorema', 'frase', 'macete', 'outro']

function montarPromptSugestao({ quantidade, nomesAssuntos, banca }) {
  return `Gere ${quantidade} "bizus" de estudo para concurso público (banca ${banca || 'genérica'}) cobrindo os assuntos: ${nomesAssuntos.join(', ')}.

Um "bizu" é um mnemônico, fórmula, teorema resumido, frase de memorização ou macete prático que ajuda o candidato a lembrar rápido na hora da prova. Priorize os bizus mais conhecidos e úteis de concurseiros experientes para cada assunto — os que realmente fazem diferença na hora da prova, não invenções forçadas.

Responda em JSON no formato:
{ "bizus": [{ "titulo": "...", "conteudo": "...", "tipo": "mnemonico|formula|teorema|frase|macete|outro", "assunto": "..." }] }
O campo "titulo" é curto (o nome do mnemônico/regra). O campo "conteudo" é o bizu completo, explicado o suficiente para ser útil sozinho, sem precisar de mais contexto.
O campo "assunto" deve ser EXATAMENTE um dos assuntos listados acima.
Responda SOMENTE com o JSON.`
}

// GET /bizus?targetExamId=&disciplina= — lista com filtros opcionais.
export async function listarBizus(req, res) {
  const { targetExamId, disciplina } = req.query

  let query = supabaseAdmin.from('bizus').select('*').eq('user_id', req.usuario.id).order('disciplina').order('criado_em', { ascending: false })

  if (targetExamId) query = query.eq('target_exam_id', targetExamId)
  if (disciplina) query = query.eq('disciplina', disciplina)

  const { data, error } = await query
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function criarBizu(req, res) {
  const { targetExamId, disciplina, titulo, conteudo, tipo } = req.body
  if (!disciplina || !titulo || !conteudo) return res.status(400).json({ erro: 'disciplina, titulo e conteudo são obrigatórios.' })

  const { data, error } = await supabaseAdmin
    .from('bizus')
    .insert({
      user_id: req.usuario.id,
      target_exam_id: targetExamId || null,
      disciplina,
      titulo,
      conteudo,
      tipo: tipo || 'mnemonico',
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function atualizarBizu(req, res) {
  const { disciplina, titulo, conteudo, tipo, favorito } = req.body

  const atualizacao = {}
  if (disciplina !== undefined) atualizacao.disciplina = disciplina
  if (titulo !== undefined) atualizacao.titulo = titulo
  if (conteudo !== undefined) atualizacao.conteudo = conteudo
  if (tipo !== undefined) atualizacao.tipo = tipo
  if (favorito !== undefined) atualizacao.favorito = favorito

  const { data, error } = await supabaseAdmin
    .from('bizus')
    .update(atualizacao)
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function removerBizu(req, res) {
  const { error } = await supabaseAdmin.from('bizus').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

function normalizarTexto(texto) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

// POST /bizus/sugerir — pede à IA mnemônicos/fórmulas/macetes conhecidos para os
// assuntos selecionados do edital (mesmo esqueleto de flashcardsController.gerarFlashcards),
// já vêm marcados como favorito=false pra o usuário escolher o que vale guardar.
export async function sugerirBizus(req, res) {
  const { targetExamId, disciplinaIds, quantidade = 8 } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return res.status(422).json({ erro: 'Cadastre o edital deste concurso antes de pedir sugestões de bizus.' })

  let query = supabaseAdmin
    .from('syllabus_subjects')
    .select('id, nome, syllabus_items(id, assunto, subassunto)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', req.usuario.id)

  if (Array.isArray(disciplinaIds) && disciplinaIds.length > 0) query = query.in('id', disciplinaIds)

  const { data: materias } = await query

  const assuntosElegiveis = (materias ?? []).flatMap((m) =>
    (m.syllabus_items ?? []).map((item) => ({
      disciplina: m.nome,
      texto: item.subassunto ? `${item.assunto} — ${item.subassunto}` : item.assunto,
    })),
  )

  if (assuntosElegiveis.length === 0) {
    return res.status(422).json({ erro: 'As matérias selecionadas ainda não têm assuntos cadastrados no Edital.' })
  }

  const { data: concurso } = await supabaseAdmin.from('target_exams').select('banca').eq('id', targetExamId).maybeSingle()

  try {
    await debitarCreditos(req.usuario.id, quantidade * CUSTO_CREDITOS_POR_BIZU)

    const nomesAssuntos = [...new Set(assuntosElegiveis.map((a) => a.texto))]
    const { json } = await chamarIaJson({
      prompt: montarPromptSugestao({ quantidade, nomesAssuntos, banca: concurso?.banca }),
      modelo: 'gpt-4o-mini',
    })

    const gerados = json.bizus ?? []
    if (gerados.length === 0) return res.status(502).json({ erro: 'A IA não retornou sugestões válidas. Tente novamente.' })

    const disciplinaPorAssuntoNormalizado = Object.fromEntries(assuntosElegiveis.map((a) => [normalizarTexto(a.texto), a.disciplina]))

    const linhas = gerados.map((b) => ({
      user_id: req.usuario.id,
      target_exam_id: targetExamId,
      disciplina: disciplinaPorAssuntoNormalizado[normalizarTexto(b.assunto)] ?? assuntosElegiveis[0].disciplina,
      titulo: b.titulo,
      conteudo: b.conteudo,
      tipo: TIPOS_VALIDOS.includes(b.tipo) ? b.tipo : 'outro',
      origem: 'ia_gerada',
    }))

    const { data: salvos, error } = await supabaseAdmin.from('bizus').insert(linhas).select()
    if (error) return res.status(500).json({ erro: error.message })

    res.status(201).json(salvos)
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    if (erro instanceof IaNaoConfiguradaError) return res.status(503).json({ erro: 'IA não configurada no servidor.' })
    console.error('[sugerirBizus]', erro)
    res.status(500).json({ erro: 'Falha ao sugerir bizus.' })
  }
}
