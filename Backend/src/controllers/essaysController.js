import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'
import { extrairTextoRedacao } from '../services/extrairTextoRedacao.js'
import { creditarRedacaoAvaliada } from '../services/vPoints.js'

const CUSTO_CREDITOS_AVALIACAO = 15
const BUCKET = 'essay-uploads'

const CRITERIOS_PADRAO = [
  { nome: 'Domínio da norma culta', descricao: 'Ortografia, gramática, concordância, pontuação', peso: 20 },
  { nome: 'Compreensão do tema', descricao: 'Aderência à proposta apresentada', peso: 20 },
  { nome: 'Coerência e coesão', descricao: 'Organização lógica das ideias e articulação textual', peso: 20 },
  { nome: 'Argumentação', descricao: 'Qualidade e consistência dos argumentos', peso: 20 },
  { nome: 'Estrutura e proposta de intervenção', descricao: 'Estrutura textual adequada ao gênero e, se aplicável, proposta de solução', peso: 20 },
]

function montarPromptAvaliacao({ texto, tema, modelo }) {
  const criterios = modelo?.criterios?.length > 0 ? modelo.criterios : CRITERIOS_PADRAO
  const criteriosTexto = criterios.map((c) => `- ${c.nome} (peso ${c.peso}%): ${c.descricao}`).join('\n')

  return `Você é um corretor experiente de redações de concurso público, avaliando no padrão da banca ${modelo?.banca || 'do concurso'}.

TIPO DE REDAÇÃO EXIGIDO: ${modelo?.tipo_redacao || 'dissertativo-argumentativo'}
${modelo?.limite_linhas ? `LIMITE DE LINHAS: ${modelo.limite_linhas}` : ''}
${modelo?.limite_palavras ? `LIMITE DE PALAVRAS: ${modelo.limite_palavras}` : ''}
${modelo?.observacoes ? `OBSERVAÇÕES DO EDITAL: ${modelo.observacoes}` : ''}

CRITÉRIOS DE AVALIAÇÃO (use exatamente estes, com estes pesos):
${criteriosTexto}

TEMA PROPOSTO: ${tema || '(não informado — avalie como redação livre)'}

TEXTO DA REDAÇÃO DO ALUNO:
"""
${texto}
"""

Avalie rigorosamente como um corretor de banca faria. Responda em JSON EXATAMENTE neste formato:
{
  "notaFinal": 78.5,
  "notaMaxima": 100,
  "avaliacaoPorCriterio": [
    { "nome": "Domínio da norma culta", "peso": 20, "nota": 16, "notaMaxima": 20, "comentario": "..." }
  ],
  "pontosFortes": ["...", "..."],
  "pontosFracos": ["...", "..."],
  "errosDestacados": [
    { "trecho": "copie AQUI o trecho EXATO do texto do aluno que tem o erro", "tipo": "gramatical", "explicacao": "o que está errado e como corrigir", "correcao": "o trecho já corrigido" }
  ],
  "sugestoes": "Texto corrido com sugestões concretas de melhoria para a próxima redação."
}

REGRAS:
1. "avaliacaoPorCriterio" deve ter uma entrada para CADA critério listado acima, com a nota proporcional ao peso.
2. "notaFinal" é a soma das notas por critério.
3. Seja específico nos comentários — cite trechos ou problemas concretos do texto, não generalidades.
4. Se o texto ultrapassar ou ficar muito abaixo do limite de linhas/palavras informado, penalize e mencione isso em "pontosFracos".
5. "errosDestacados": liste os erros CONCRETOS encontrados no texto, um por objeto. O campo "trecho" deve ser uma CÓPIA LITERAL e exata de um pedaço do texto do aluno (as mesmas palavras, mesma grafia do erro), curto (poucas palavras), para o sistema conseguir localizar e pintar de vermelho no texto. Priorize erros "tipo": "gramatical" (ortografia, concordância, regência, pontuação, crase) e "tipo": "coesao" (coesão/coerência, conectivos, repetição, ambiguidade). Inclua no máximo 25 erros, os mais relevantes. Se não houver erros de um tipo, não invente. NUNCA altere o texto no campo "trecho" — ele precisa bater exatamente com o original.
6. Responda SOMENTE com o JSON, sem texto antes ou depois, sem markdown.`
}

async function obterModeloComConcurso(userId, targetExamId) {
  const [{ data: modelo }, { data: concurso }] = await Promise.all([
    supabaseAdmin.from('essay_models').select('*').eq('user_id', userId).eq('target_exam_id', targetExamId).maybeSingle(),
    supabaseAdmin.from('target_exams').select('banca').eq('id', targetExamId).eq('user_id', userId).maybeSingle(),
  ])
  if (!modelo) return concurso ? { banca: concurso.banca } : null
  return { ...modelo, banca: concurso?.banca }
}

// Recebe a redação (texto direto OU arquivo PDF/Word/imagem), extrai o texto quando
// necessário, avalia via IA seguindo o modelo de correção do concurso (essay_models) e
// grava redação + avaliação. Tudo síncrono numa chamada só — a avaliação de uma redação
// não é tão pesada quanto gerar um simulado inteiro de questões.
export async function enviarRedacao(req, res) {
  const { targetExamId, essayPromptId, textoDireto } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })
  if (!req.file && !textoDireto?.trim()) {
    return res.status(400).json({ erro: 'Envie um arquivo (PDF/Word/imagem) ou o texto da redação.' })
  }

  try {
    let texto = textoDireto?.trim()
    let arquivoTipo = 'texto_direto'
    let arquivoUrl = null

    if (req.file) {
      const extraido = await extrairTextoRedacao(req.file)
      texto = extraido.texto?.trim()
      arquivoTipo = extraido.tipo
    }

    if (!texto || texto.length < 50) {
      return res.status(422).json({ erro: 'Não foi possível obter um texto de redação válido (muito curto ou vazio).' })
    }

    if (req.file) {
      const caminho = `${req.usuario.id}/${Date.now()}-${req.file.originalname}`
      const { error: erroUpload } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(caminho, req.file.buffer, { contentType: req.file.mimetype })
      if (!erroUpload) {
        arquivoUrl = supabaseAdmin.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl
      }
    }

    let tema = null
    if (essayPromptId) {
      const { data: prompt } = await supabaseAdmin.from('essay_prompts').select('tema').eq('id', essayPromptId).maybeSingle()
      tema = prompt?.tema ?? null
    }

    const { data: essay, error: erroEssay } = await supabaseAdmin
      .from('essays')
      .insert({
        user_id: req.usuario.id,
        target_exam_id: targetExamId,
        essay_prompt_id: essayPromptId ?? null,
        arquivo_url: arquivoUrl,
        arquivo_tipo: arquivoTipo,
        texto_extraido: texto,
        status: 'avaliando',
      })
      .select()
      .single()

    if (erroEssay) return res.status(500).json({ erro: erroEssay.message })

    const modelo = await obterModeloComConcurso(req.usuario.id, targetExamId)

    await debitarCreditos(req.usuario.id, CUSTO_CREDITOS_AVALIACAO)

    const { json } = await chamarIaJson({ prompt: montarPromptAvaliacao({ texto, tema, modelo }) })

    if (json.notaFinal === undefined || !Array.isArray(json.avaliacaoPorCriterio)) {
      await supabaseAdmin.from('essays').update({ status: 'erro' }).eq('id', essay.id)
      return res.status(502).json({ erro: 'A IA não retornou uma avaliação válida. Tente novamente.' })
    }

    const { data: avaliacao, error: erroAvaliacao } = await supabaseAdmin
      .from('essay_evaluations')
      .insert({
        user_id: req.usuario.id,
        essay_id: essay.id,
        nota_final: json.notaFinal,
        nota_maxima: json.notaMaxima ?? 100,
        avaliacao_por_criterio: json.avaliacaoPorCriterio,
        pontos_fortes: json.pontosFortes ?? [],
        pontos_fracos: json.pontosFracos ?? [],
        erros_destacados: Array.isArray(json.errosDestacados) ? json.errosDestacados : [],
        sugestoes: json.sugestoes ?? null,
      })
      .select()
      .single()

    if (erroAvaliacao) return res.status(500).json({ erro: erroAvaliacao.message })

    await supabaseAdmin.from('essays').update({ status: 'avaliada' }).eq('id', essay.id)
    await creditarRedacaoAvaliada(req.usuario.id, essay.id)

    res.status(201).json({ ...essay, status: 'avaliada', essay_evaluations: [avaliacao] })
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[enviarRedacao]', erro)
    res.status(500).json({ erro: erro.message?.includes('suportado') ? erro.message : 'Falha ao avaliar a redação.' })
  }
}

export async function listarRedacoes(req, res) {
  const { targetExamId } = req.query
  let query = supabaseAdmin
    .from('essays')
    .select('*, essay_evaluations(*), essay_prompts(tema)')
    .eq('user_id', req.usuario.id)
    .order('criado_em', { ascending: false })

  if (targetExamId) query = query.eq('target_exam_id', targetExamId)

  const { data, error } = await query
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function obterRedacao(req, res) {
  const { data, error } = await supabaseAdmin
    .from('essays')
    .select('*, essay_evaluations(*), essay_prompts(tema, coletanea)')
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .single()

  if (error) return res.status(404).json({ erro: 'Redação não encontrada.' })
  res.json(data)
}

export async function removerRedacao(req, res) {
  const { error } = await supabaseAdmin.from('essays').delete().eq('id', req.params.id).eq('user_id', req.usuario.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}
