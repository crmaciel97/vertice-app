import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'
import { extrairTextoPdf } from '../services/extrairTextoPdf.js'

const CUSTO_CREDITOS_EXTRACAO = 10
const LIMITE_CARACTERES = 100000

function montarPromptModeloRedacao(textoEdital) {
  return `Você recebe o texto de um edital de concurso público. Sua tarefa é identificar as regras da prova de REDAÇÃO/DISCURSIVA exigida (se houver) e devolver em JSON EXATAMENTE neste formato:
{
  "temRedacao": true,
  "tipoRedacao": "dissertativo-argumentativo",
  "limiteLinhas": 30,
  "limitePalavras": null,
  "criterios": [
    { "nome": "Domínio da norma culta", "descricao": "Ortografia, gramática, concordância", "peso": 20 },
    { "nome": "Compreensão do tema", "descricao": "Aderência à proposta apresentada", "peso": 30 }
  ],
  "observacoes": "Texto motivador obrigatório, mínimo de 20 linhas."
}

REGRAS OBRIGATÓRIAS:
1. "tipoRedacao" deve descrever o gênero textual exigido (ex: "dissertativo-argumentativo", "discursivo técnico-jurídico", "estudo de caso", "peça processual", "ofício"). Se o edital não deixar claro, use "dissertativo-argumentativo" como padrão de concurso público.
2. "criterios" deve listar os critérios de correção/avaliação da redação exatamente como aparecem no edital (conteúdo, coesão, coerência, domínio da norma culta, estrutura, etc.), com o peso percentual de cada um se informado — se não houver peso explícito, distribua os pesos igualmente somando 100.
3. Se o edital não mencionar prova de redação/discursiva nenhuma, responda { "temRedacao": false }.
4. Não invente critérios que não constam no edital — na ausência de detalhamento, use os critérios padrão de bancas de concurso público (domínio da norma culta, coerência/coesão, argumentação, adequação ao tema, estrutura).
5. Responda SOMENTE com o JSON, sem texto antes ou depois, sem markdown.

TEXTO DO EDITAL:
"""
${textoEdital.slice(0, LIMITE_CARACTERES)}
"""`
}

// Extrai (uma vez por concurso) o modelo de correção de redação a partir do PDF do
// edital já cadastrado — tipo de redação exigido, limite de linhas/palavras e critérios
// de avaliação da banca. Reaproveitado em toda redação gerada/avaliada para esse concurso.
export async function extrairModeloRedacao(req, res) {
  const { targetExamId } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })
  if (!req.file) return res.status(400).json({ erro: 'Nenhum arquivo PDF do edital enviado.' })

  try {
    const texto = await extrairTextoPdf(req.file.buffer)
    if (!texto || texto.trim().length < 50) {
      return res.status(422).json({
        erro: 'Não foi possível extrair texto deste PDF. Ele pode ser um arquivo escaneado (imagem) — tente um PDF com texto selecionável.',
      })
    }

    await debitarCreditos(req.usuario.id, CUSTO_CREDITOS_EXTRACAO)

    const { json } = await chamarIaJson({ prompt: montarPromptModeloRedacao(texto) })

    if (json.temRedacao === false) {
      return res.status(422).json({
        erro: 'Não identifiquei uma prova de redação/discursiva neste edital. Confira se o PDF enviado é o edital completo do concurso.',
      })
    }

    const { data: modelo, error } = await supabaseAdmin
      .from('essay_models')
      .upsert(
        {
          user_id: req.usuario.id,
          target_exam_id: targetExamId,
          tipo_redacao: json.tipoRedacao ?? 'dissertativo-argumentativo',
          limite_linhas: json.limiteLinhas ?? null,
          limite_palavras: json.limitePalavras ?? null,
          criterios: json.criterios ?? [],
          observacoes: json.observacoes ?? null,
        },
        { onConflict: 'target_exam_id' },
      )
      .select()
      .single()

    if (error) return res.status(500).json({ erro: error.message })
    res.status(201).json(modelo)
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[extrairModeloRedacao]', erro)
    res.status(500).json({ erro: 'Falha ao processar o PDF do edital.' })
  }
}

export async function obterModeloRedacao(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data, error } = await supabaseAdmin
    .from('essay_models')
    .select('*')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}
