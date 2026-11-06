import OpenAI from 'openai'

// Abstração única de chamada de LLM (seção 3 do documento mestre): toda IA do Vértice
// passa por aqui. A chave de API fica só nesta variável de ambiente do Backend — nunca
// é enviada ao Frontend, nunca é armazenada por usuário (modelo BYOK foi abandonado).
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const MODELO_PADRAO = 'gpt-4o-mini'
const MODELO_QUALIDADE = 'gpt-4o'

export class IaNaoConfiguradaError extends Error {
  constructor() {
    super('OPENAI_API_KEY não configurada no Backend.')
    this.name = 'IaNaoConfiguradaError'
  }
}

function garantirConfigurada() {
  if (!process.env.OPENAI_API_KEY) throw new IaNaoConfiguradaError()
}

// Chamada que espera resposta em JSON estrito (extração de edital, geração de questões).
// Usa response_format json_object da OpenAI para reduzir a chance de texto fora do JSON.
export async function chamarIaJson({ prompt, modelo = MODELO_QUALIDADE, temperatura = 0.3, maxTokens = 16384 }) {
  garantirConfigurada()

  const resposta = await client.chat.completions.create({
    model: modelo,
    temperature: temperatura,
    max_tokens: maxTokens,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: prompt }],
  })

  const finalizouPorLimiteDeTokens = resposta.choices[0]?.finish_reason === 'length'
  const texto = resposta.choices[0]?.message?.content ?? '{}'

  let json
  try {
    json = JSON.parse(texto)
  } catch {
    throw new Error(
      finalizouPorLimiteDeTokens
        ? 'A resposta da IA foi cortada por ser grande demais (edital muito extenso). Tente novamente ou divida o PDF.'
        : 'A IA retornou um JSON inválido.',
    )
  }

  return { json, usoTokens: resposta.usage, truncado: finalizouPorLimiteDeTokens }
}

// Chamada de texto livre (chat do Vértice IA, incidência em provas anteriores).
export async function chamarIaTexto({ prompt, modelo = MODELO_PADRAO, temperatura = 0.5 }) {
  garantirConfigurada()

  const resposta = await client.chat.completions.create({
    model: modelo,
    temperature: temperatura,
    messages: [{ role: 'user', content: prompt }],
  })

  return { texto: resposta.choices[0]?.message?.content ?? '', usoTokens: resposta.usage }
}

// OCR/transcrição de imagem via GPT-4o Vision — usado pra extrair o texto de uma foto
// de redação manuscrita (PNG/JPG), já que pdf-parse/mammoth só lidam com texto digital.
export async function transcreverImagem({ base64, mimeType, prompt }) {
  garantirConfigurada()

  const resposta = await client.chat.completions.create({
    model: MODELO_QUALIDADE,
    temperature: 0,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
        ],
      },
    ],
  })

  return { texto: resposta.choices[0]?.message?.content ?? '', usoTokens: resposta.usage }
}

// Chat com imagem anexada (GPT-4o Vision) — usado quando o aluno cola o PRINT/FOTO de
// uma questão no Vértice IA. Diferente de transcreverImagem, aqui o modelo RESOLVE a
// questão olhando a imagem direto (vê o enunciado, as alternativas, a figura geométrica,
// o gráfico), em vez de a gente tentar extrair texto de uma imagem (que falhava: o
// controller mandava a imagem pro pdf-parse e a IA respondia uma questão inventada).
// `detail: 'high'` faz o modelo ler bem texto pequeno de enunciado.
export async function chamarIaTextoComImagem({ prompt, base64, mimeType, temperatura = 0.4 }) {
  garantirConfigurada()

  const resposta = await client.chat.completions.create({
    model: MODELO_QUALIDADE,
    temperature: temperatura,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}`, detail: 'high' } },
        ],
      },
    ],
  })

  return { texto: resposta.choices[0]?.message?.content ?? '', usoTokens: resposta.usage }
}

export { MODELO_PADRAO, MODELO_QUALIDADE }
