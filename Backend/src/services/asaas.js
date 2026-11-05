// Cliente único da API do Asaas (gateway de pagamento brasileiro) — toda cobrança do
// Vértice passa por aqui. A chave de API fica só na variável de ambiente ASAAS_API_KEY
// do Backend: nunca vai pro Frontend, nunca é gravada por usuário. Mesma filosofia do
// services/ia.js com a OPENAI_API_KEY.
//
// Ambiente: a chave de produção começa com "$aact_prod_" e a de sandbox com "$aact_hmlg_".
// Detectamos o ambiente pela própria chave pra não errar a URL base (cobrar de verdade
// usando chave de teste, ou o contrário).

const BASE_PRODUCAO = 'https://api.asaas.com/v3'
const BASE_SANDBOX = 'https://api-sandbox.asaas.com/v3'

export class AsaasNaoConfiguradoError extends Error {
  constructor() {
    super('ASAAS_API_KEY não configurada no Backend.')
    this.name = 'AsaasNaoConfiguradoError'
  }
}

// Erro de chamada à API do Asaas — carrega o status HTTP e as mensagens que o Asaas
// devolve (ele manda um array `errors` com { code, description }), pra o controller
// poder repassar algo útil ao usuário sem vazar detalhes internos.
export class AsaasApiError extends Error {
  constructor(status, mensagens) {
    super(mensagens?.[0]?.description || `Erro na API do Asaas (HTTP ${status}).`)
    this.name = 'AsaasApiError'
    this.status = status
    this.mensagens = mensagens ?? []
  }
}

function chave() {
  const k = process.env.ASAAS_API_KEY
  if (!k) throw new AsaasNaoConfiguradoError()
  return k
}

function baseUrl() {
  // Sandbox só quando a chave é claramente de homologação; qualquer outra coisa (inclusive
  // chave ausente, que já estourou em chave()) assume produção pra não cobrar errado.
  return chave().startsWith('$aact_hmlg_') ? BASE_SANDBOX : BASE_PRODUCAO
}

async function requisitar(metodo, caminho, corpo) {
  const resposta = await fetch(`${baseUrl()}${caminho}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      access_token: chave(),
      // O Asaas exige um User-Agent identificável; sem ele algumas contas retornam 403.
      'User-Agent': 'Vertice/1.0',
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })

  const texto = await resposta.text()
  const dados = texto ? JSON.parse(texto) : {}

  if (!resposta.ok) {
    throw new AsaasApiError(resposta.status, dados.errors)
  }
  return dados
}

// Acha um cliente Asaas pelo e-mail (pra não duplicar cadastro a cada checkout) ou cria
// um novo. Guardamos o id retornado em profiles.asaas_customer_id pra reusar nas próximas.
export async function obterOuCriarCliente({ nome, email, cpfCnpj }) {
  // Tenta reaproveitar por e-mail — o Asaas permite filtrar a listagem de clientes.
  const busca = await requisitar('GET', `/customers?email=${encodeURIComponent(email)}`)
  if (busca?.data?.length > 0) return busca.data[0]

  const corpo = { name: nome, email }
  // CPF/CNPJ é opcional pra criar o cliente, mas obrigatório pra gerar boleto/PIX; quando
  // o aluno informa, mandamos (o Asaas valida o dígito verificador).
  if (cpfCnpj) corpo.cpfCnpj = cpfCnpj.replace(/\D/g, '')
  return requisitar('POST', '/customers', corpo)
}

// Cria uma ASSINATURA recorrente (cobra todo mês automaticamente). billingType:
//  - 'UNDEFINED' deixa o aluno escolher PIX/cartão/boleto na tela de pagamento do Asaas.
//  - ciclo MONTHLY cobra mensalmente a partir de nextDueDate.
export async function criarAssinatura({ customerId, valor, descricao, vencimento, referenciaExterna }) {
  return requisitar('POST', '/subscriptions', {
    customer: customerId,
    billingType: 'UNDEFINED',
    cycle: 'MONTHLY',
    value: valor,
    nextDueDate: vencimento,
    description: descricao,
    externalReference: referenciaExterna,
  })
}

// Busca a primeira cobrança gerada por uma assinatura — é dela que sai o invoiceUrl
// (a página de pagamento que o aluno abre). O Asaas gera a cobrança logo após criar a
// assinatura, mas pode haver uma pequena defasagem; o controller lida com isso.
export async function primeiraCobrancaDaAssinatura(subscriptionId) {
  const dados = await requisitar('GET', `/subscriptions/${subscriptionId}/payments?limit=1`)
  return dados?.data?.[0] ?? null
}

export async function cancelarAssinatura(subscriptionId) {
  return requisitar('DELETE', `/subscriptions/${subscriptionId}`)
}
