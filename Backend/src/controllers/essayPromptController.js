import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'

const CUSTO_CREDITOS_TEMA = 5

function montarPromptTema({ tipoRedacao, orgao, cargo, banca }) {
  return `Gere um tema de redação inédito no estilo ${tipoRedacao || 'dissertativo-argumentativo'}, adequado a um concurso público
${orgao ? `do órgão ${orgao}` : ''}${cargo ? ` para o cargo ${cargo}` : ''}${banca ? ` (banca ${banca})` : ''}.
Responda em JSON no formato: { "tema": "título/comando da proposta de redação", "coletanea": "1 a 3 textos motivadores curtos, separados por quebra de linha, como costuma vir em provas de concurso" }
O tema deve ser atual, relevante para a administração pública ou a área do cargo, e permitir defesa de ponto de vista.
Responda SOMENTE com o JSON.`
}

// Gera um tema de redação novo via IA, adaptado ao tipo de redação e ao órgão/cargo/
// banca do concurso (se o essay_model já tiver sido extraído do edital) — senão usa
// o padrão dissertativo-argumentativo genérico.
export async function gerarTema(req, res) {
  const { targetExamId } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  try {
    const [{ data: concurso }, { data: modelo }] = await Promise.all([
      supabaseAdmin.from('target_exams').select('orgao, cargo, banca').eq('id', targetExamId).eq('user_id', req.usuario.id).maybeSingle(),
      supabaseAdmin.from('essay_models').select('tipo_redacao').eq('target_exam_id', targetExamId).eq('user_id', req.usuario.id).maybeSingle(),
    ])

    await debitarCreditos(req.usuario.id, CUSTO_CREDITOS_TEMA)

    const { json } = await chamarIaJson({
      prompt: montarPromptTema({ tipoRedacao: modelo?.tipo_redacao, orgao: concurso?.orgao, cargo: concurso?.cargo, banca: concurso?.banca }),
      modelo: 'gpt-4o-mini',
    })

    if (!json.tema) return res.status(502).json({ erro: 'A IA não retornou um tema válido. Tente novamente.' })

    const { data, error } = await supabaseAdmin
      .from('essay_prompts')
      .insert({ user_id: req.usuario.id, target_exam_id: targetExamId, tema: json.tema, coletanea: json.coletanea ?? null })
      .select()
      .single()

    if (error) return res.status(500).json({ erro: error.message })
    res.status(201).json(data)
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[gerarTema]', erro)
    res.status(500).json({ erro: 'Falha ao gerar o tema.' })
  }
}

export async function listarTemas(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data, error } = await supabaseAdmin
    .from('essay_prompts')
    .select('*')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)
    .order('criado_em', { ascending: false })

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}
