import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaJson, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'

const CUSTO_CREDITOS_TEMA = 5

// Ângulos de enunciado para forçar variedade: sem isso a IA começava QUASE SEMPRE com
// "A importância de..." (reclamação do usuário). Sorteamos um ângulo e proibimos o clichê.
const ANGULOS_TEMA = [
  'os desafios e os limites de',
  'os impactos de',
  'em que medida o Estado deve intervir em',
  'o papel da tecnologia diante de',
  'caminhos para enfrentar',
  'os dilemas éticos de',
  'tensão entre liberdade individual e interesse coletivo em',
  'as consequências sociais de',
]

function montarPromptTema({ tipoRedacao, orgao, cargo, banca }) {
  const angulo = ANGULOS_TEMA[Math.floor(Math.random() * ANGULOS_TEMA.length)]
  const ano = new Date().getFullYear()

  return `Você é um elaborador de provas de redação de concursos públicos. Gere UM tema inédito e instigante,
no estilo ${tipoRedacao || 'dissertativo-argumentativo'}, para concurso público${orgao ? ` do órgão ${orgao}` : ''}${cargo ? ` (cargo: ${cargo})` : ''}${banca ? `, banca ${banca}` : ''}.

REGRAS OBRIGATÓRIAS DO TEMA:
- NÃO comece o título com "A importância de" nem com "A importância da/do" — isso é proibido e soa amador.
- Evite também "Os desafios da sociedade moderna" e outros clichês genéricos.
- Enquadre o tema por este ângulo: "${angulo} ...". Ex.: "${angulo.charAt(0).toUpperCase() + angulo.slice(1)} ... na sociedade brasileira".
- Prefira recortes ATUAIS e concretos (debates de ${ano - 1}-${ano}): ex. regulação de inteligência artificial,
  desinformação, saúde mental, crise climática, trabalho por aplicativos, privacidade de dados, inclusão.
- O tema deve ser polêmico o suficiente para permitir TESE e defesa de ponto de vista — não um tema de senso comum.
- Adeque ao universo do cargo/órgão quando fizer sentido (ex.: defesa, segurança, fiscalização).

COLETÂNEA (textos motivadores): produza 2 ou 3 fragmentos CURTOS e DE GÊNEROS DIFERENTES (ex.: um trecho de reportagem
com dado numérico plausível; uma fala/citação; um fragmento de lei ou dado de pesquisa). Devem dialogar entre si e dar
repertório real, sem se repetir. Não invente fontes específicas falsas; use formulações genéricas ("segundo pesquisa recente...").

Responda SOMENTE com JSON válido no formato:
{ "tema": "comando completo da proposta (1 a 2 frases)", "coletanea": "os fragmentos, separados por uma linha em branco" }`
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
      // Temperatura mais alta → mais variedade de tema (menos repetição do mesmo clichê).
      temperatura: 0.9,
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
