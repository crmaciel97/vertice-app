import { supabaseAdmin } from '../config/supabaseClient.js'
import { chamarIaTexto, chamarIaTextoComImagem, IaNaoConfiguradaError } from '../services/ia.js'
import { debitarCreditos, LimiteIaAtingidoError } from '../services/creditosIa.js'
import { extrairTextoPdf } from '../services/extrairTextoPdf.js'

const CUSTO_CREDITOS_CHAT = 2
const MIMES_IMAGEM = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']

const INSTRUCOES_POR_MODO = {
  dica: 'Dê uma DICA para o usuário resolver sozinho — não entregue a resposta. Aponte o caminho ou o conceito-chave envolvido.',
  explicar: 'Explique o conceito por trás da questão, de forma clara e didática, sem necessariamente resolver a questão.',
  resolver_comigo: 'Guie o usuário passo a passo para ele mesmo chegar na resposta — faça perguntas, não entregue a resposta pronta de imediato.',
  mostrar_solucao: 'Mostre a resolução completa e a resposta correta, com justificativa.',
  ensinar_do_zero: 'Explique o assunto do zero, como se o usuário nunca tivesse visto isso antes, antes de tocar na questão específica.',
}

function montarPrompt({ modo, pergunta, textoAnexo, concurso, temImagem }) {
  const instrucao = INSTRUCOES_POR_MODO[modo]
  const contexto = textoAnexo ? `\n\nMATERIAL ANEXADO PELO USUÁRIO:\n"""${textoAnexo.slice(0, 20000)}"""` : ''
  // Quando o anexo é uma IMAGEM (print/foto da questão), o modelo vê a imagem direto.
  const contextoImagem = temImagem
    ? '\n\nO USUÁRIO ANEXOU UMA IMAGEM (print ou foto da questão). LEIA a imagem com atenção: enunciado, dados, figura e TODAS as alternativas. Resolva EXATAMENTE a questão da imagem — não invente outra questão. Se algo na imagem estiver ilegível, diga claramente o que não deu para ler em vez de chutar.'
    : ''
  // Contexto de concurso (item 5 do feedback): sem isso, a IA respondia perguntas de
  // forma genérica sem saber pra qual banca/cargo o aluno está se preparando — relevante
  // sobretudo em Direito, onde bancas diferentes cobram ênfases diferentes.
  const contextoConcurso = concurso
    ? `\n\nO usuário está se preparando para: ${concurso.nome_concurso}${concurso.cargo ? ` (cargo: ${concurso.cargo})` : ''}${concurso.orgao ? ` — órgão ${concurso.orgao}` : ''}${concurso.banca ? `, banca ${concurso.banca}` : ''}. Adapte o nível e o estilo da resposta a esse contexto quando fizer sentido (ex: jurisprudência/posição que a banca costuma cobrar).`
    : ''

  return `Você é o Vértice IA, tutor de questões para concursos públicos. Modo: ${modo}.
${instrucao}

Para questões de Direito, cite o dispositivo legal quando aplicável e NUNCA invente jurisprudência.

SEJA DIDÁTICO (prioridade máxima):
- Resolva SEMPRE passo a passo, um passo por vez, explicando o PORQUÊ de cada passo —
  não só o "como". O aluno precisa entender, não decorar.
- Quando houver mais de uma forma de resolver (ex.: por fórmula e por lógica; algébrica e
  geométrica), mostre a principal e acrescente uma seção "## Outra forma de resolver" com
  o caminho alternativo, de forma resumida.
- Ao final, destaque a "pegadinha" ou o erro mais comum naquele tipo de questão, quando houver.

FORMATAÇÃO DA RESPOSTA (siga à risca — é o que torna a explicação fácil de entender):
- Escreva em Markdown. Use títulos curtos (##), **negrito** para o que importa, *itálico*
  para ênfase leve e ~~tachado~~ para mostrar o que NÃO fazer / alternativa descartada.
- Use listas (numeradas para passos, com marcadores para itens soltos).
- Quando a resolução tiver passos, numere-os de forma clara ("## Passo 1 — ...").
- Para comparar opções/métodos, use uma tabela Markdown.
- TODA matemática deve vir em LaTeX, nunca em texto puro. MUITO IMPORTANTE: use SEMPRE
  cifrões como delimitador — NUNCA use \\( \\) nem \\[ \\] nem parênteses comuns ( ) ou
  colchetes [ ] em volta de fórmula (o sistema não os renderiza, a fórmula aparece crua):
  - ERRADO: "a derivada (\\cos(x))", "a) (3(\\sqrt{3}+2))", "[ \\int x\\,dx ]".
  - CERTO:  "a derivada $\\cos(x)$", "a) $3(\\sqrt{3}+2)$", "$$\\int x\\,dx$$".
  - Até alternativas de múltipla escolha com fórmula vão entre cifrões: "a) $3(\\sqrt{3}+2)$".
  - Fórmula no meio da frase: use $ ... $  (ex.: a área é $A = \\pi r^2$).
  - Fórmula em destaque (uma linha só): use $$ ... $$ em linha separada.
  - Use LaTeX para frações (\\frac{a}{b}), raízes (\\sqrt{x}), expoentes (x^2),
    integrais (\\int), derivadas (\\frac{d}{dx}), somatórios (\\sum), etc.
  - Nunca escreva uma fórmula como texto cru entre colchetes (ex.: "[ \\int x\\,dx ]").
- Se a explicação envolver o GRÁFICO de uma função de uma variável (parábola, reta,
  exponencial, derivada, etc.), inclua um bloco de código com a linguagem "grafico"
  contendo APENAS um JSON assim (o sistema desenha o gráfico para o aluno):
  \`\`\`grafico
  { "funcoes": [{ "expr": "x^2 - 2*x", "label": "f(x)" }], "xMin": -5, "xMax": 5 }
  \`\`\`
  Use a sintaxe de expressão JS (use *, /, ^, sqrt(x), sin(x), cos(x), exp(x), log(x)).
  Só inclua o bloco "grafico" quando um gráfico realmente ajudar; caso contrário, não inclua.
- Se a explicação envolver uma FIGURA GEOMÉTRICA, inclua um bloco de código com a
  linguagem "geometria" contendo APENAS um JSON de um destes tipos (o sistema desenha
  a figura exata com as medidas):
  { "tipo": "triangulo_retangulo", "cateto1": 3, "cateto2": 4 }
  { "tipo": "triangulo", "base": 6, "altura": 4, "rotulo": "ABC" }
  { "tipo": "circulo", "raio": 5 }
  { "tipo": "retangulo", "base": 8, "altura": 3 }
  { "tipo": "quadrado", "lado": 5 }
  Use SOMENTE esses tipos e medidas numéricas. Não invente outros tipos de figura.
- Termine com uma linha "**Resposta:** ..." quando a questão tiver uma resposta objetiva.${contextoConcurso}${contextoImagem}

PERGUNTA DO USUÁRIO:
"""${pergunta}"""${contexto}`
}

// POST /vertice-ia/chat — os 5 modos da seção 8.9 (dica, explicar, resolver comigo,
// mostrar solução, ensinar do zero). Aceita texto e, opcionalmente, um PDF anexado
// (extrai o texto e manda como contexto).
export async function chat(req, res) {
  const { modo, pergunta, targetExamId } = req.body

  if (!modo || !INSTRUCOES_POR_MODO[modo]) {
    return res.status(400).json({ erro: `modo deve ser um de: ${Object.keys(INSTRUCOES_POR_MODO).join(', ')}` })
  }
  if (!pergunta && !req.file) {
    return res.status(400).json({ erro: 'pergunta ou arquivo anexado é obrigatório.' })
  }

  try {
    // Separa anexo de imagem (print/foto de questão) de anexo de PDF. A imagem vai
    // DIRETO pro modelo com visão — o erro antigo era mandar a imagem pro extrator de
    // PDF, que falhava e a IA acabava respondendo uma questão que não era a da foto.
    const ehImagem = req.file && MIMES_IMAGEM.includes(req.file.mimetype)
    let textoAnexo = null
    if (req.file && !ehImagem) {
      textoAnexo = await extrairTextoPdf(req.file.buffer)
    }

    let concurso = null
    if (targetExamId) {
      const { data } = await supabaseAdmin
        .from('target_exams')
        .select('nome_concurso, cargo, orgao, banca')
        .eq('id', targetExamId)
        .eq('user_id', req.usuario.id)
        .maybeSingle()
      concurso = data
    }

    await debitarCreditos(req.usuario.id, CUSTO_CREDITOS_CHAT)

    const prompt = montarPrompt({ modo, pergunta: pergunta ?? '(ver imagem/anexo)', textoAnexo, concurso, temImagem: ehImagem })

    const { texto } = ehImagem
      ? await chamarIaTextoComImagem({ prompt, base64: req.file.buffer.toString('base64'), mimeType: req.file.mimetype })
      : await chamarIaTexto({ prompt })

    const { data: interacao } = await supabaseAdmin
      .from('ai_interactions')
      .insert({ user_id: req.usuario.id, modo, pergunta: pergunta ?? '(anexo)', resposta: texto })
      .select()
      .single()

    res.json({ resposta: texto, interacaoId: interacao?.id })
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[verticeIa.chat]', erro)
    res.status(500).json({ erro: 'Falha ao consultar o Vértice IA.' })
  }
}

// POST /vertice-ia/incidencia — modo extra: estima quais assuntos mais caem no
// concurso-alvo, com base em conhecimento do modelo E (se o usuário subiu PDFs de
// provas anteriores) nesses PDFs como fonte primária (RAG simples via texto extraído).
export async function incidenciaProvas(req, res) {
  const { targetExamId, disciplina } = req.body
  if (!targetExamId || !disciplina) return res.status(400).json({ erro: 'targetExamId e disciplina são obrigatórios.' })

  const { data: concurso } = await supabaseAdmin
    .from('target_exams')
    .select('orgao, cargo, banca')
    .eq('id', targetExamId)
    .eq('user_id', req.usuario.id)
    .maybeSingle()

  if (!concurso) return res.status(404).json({ erro: 'Concurso não encontrado.' })

  try {
    let textoProvasAnteriores = null
    if (req.file) {
      textoProvasAnteriores = await extrairTextoPdf(req.file.buffer)
    }

    await debitarCreditos(req.usuario.id, CUSTO_CREDITOS_CHAT)

    const promptBase = `Com base no seu conhecimento sobre o concurso ${concurso.orgao ?? '(não informado)'}/${concurso.cargo ?? '(não informado)'}, banca ${concurso.banca ?? '(não informada)'}, e em provas
anteriores conhecidas, estime quais assuntos de ${disciplina} têm maior incidência histórica.
Responda em lista, do mais para o menos recorrente, e seja explícito sobre o nível de
confiança de cada estimativa.`

    const prompt = textoProvasAnteriores
      ? `${promptBase}\n\nUse PRIORITARIAMENTE o texto de provas anteriores reais abaixo como fonte, antes de recorrer ao seu conhecimento geral:\n"""${textoProvasAnteriores.slice(0, 30000)}"""`
      : promptBase

    const { texto } = await chamarIaTexto({ prompt })

    await supabaseAdmin.from('ai_interactions').insert({
      user_id: req.usuario.id,
      modo: 'incidencia_provas',
      pergunta: `Incidência em ${disciplina} — ${concurso.orgao ?? ''}`,
      resposta: texto,
    })

    res.json({ resposta: texto, baseadoEmProvasReais: !!textoProvasAnteriores })
  } catch (erro) {
    if (erro instanceof LimiteIaAtingidoError) {
      return res.status(402).json({ erro: erro.message, limiteAtingido: true })
    }
    if (erro instanceof IaNaoConfiguradaError) {
      return res.status(503).json({ erro: 'IA não configurada no servidor. Contate o suporte.' })
    }
    console.error('[verticeIa.incidenciaProvas]', erro)
    res.status(500).json({ erro: 'Falha ao estimar incidência.' })
  }
}

export async function listarHistorico(req, res) {
  const { data, error } = await supabaseAdmin
    .from('ai_interactions')
    .select('*')
    .eq('user_id', req.usuario.id)
    .order('criado_em', { ascending: false })
    .limit(50)

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}
