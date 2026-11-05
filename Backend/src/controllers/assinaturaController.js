import { supabaseAdmin } from '../config/supabaseClient.js'
import {
  obterOuCriarCliente,
  criarAssinatura,
  primeiraCobrancaDaAssinatura,
  cancelarAssinatura,
  AsaasNaoConfiguradoError,
  AsaasApiError,
} from '../services/asaas.js'
import { PLANOS, precoEfetivo, BLACK_FRIDAY, ehNovembro } from '../services/planosAssinatura.js'

// Dia de vencimento da 1ª cobrança: hoje + 1 dia, no formato YYYY-MM-DD que o Asaas
// espera. Dá uma folga de 1 dia pro PIX/boleto não "vencer" no mesmo instante.
function vencimentoInicial() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

// POST /assinatura/checkout — cria (ou reaproveita) o cliente no Asaas, abre uma
// assinatura mensal recorrente e devolve a URL de pagamento (invoiceUrl) pro Frontend
// redirecionar o aluno. O plano só é LIBERADO quando o Asaas confirmar o pagamento
// pelo webhook — aqui a gente só inicia a cobrança.
export async function iniciarCheckout(req, res) {
  const { plano: planoId, cpfCnpj } = req.body

  if (!PLANOS[planoId]) {
    return res.status(400).json({ erro: 'Plano inválido.' })
  }
  if (!cpfCnpj || cpfCnpj.replace(/\D/g, '').length < 11) {
    return res.status(400).json({ erro: 'Informe um CPF válido para gerar a cobrança (PIX/boleto exigem CPF).' })
  }

  const { data: perfil } = await supabaseAdmin
    .from('profiles')
    .select('nome_completo, asaas_customer_id')
    .eq('id', req.usuario.id)
    .single()

  // Preço vem SEMPRE do backend (com Black Friday aplicada quando for o caso).
  const valor = precoEfetivo(planoId)
  const nome = perfil?.nome_completo || req.usuario.email

  try {
    const cliente = await obterOuCriarCliente({ nome, email: req.usuario.email, cpfCnpj })

    // Guarda o id do cliente Asaas pra reusar nos próximos checkouts/cancelamentos.
    if (cliente.id && cliente.id !== perfil?.asaas_customer_id) {
      await supabaseAdmin.from('profiles').update({ asaas_customer_id: cliente.id }).eq('id', req.usuario.id)
    }

    const assinatura = await criarAssinatura({
      customerId: cliente.id,
      valor,
      descricao: `Vértice — plano ${PLANOS[planoId].nome}`,
      vencimento: vencimentoInicial(),
      // Guarda user_id e plano na referência externa pra o webhook saber quem liberar.
      referenciaExterna: `${req.usuario.id}::${planoId}`,
    })

    await supabaseAdmin
      .from('profiles')
      .update({ asaas_subscription_id: assinatura.id, plano_pendente: planoId })
      .eq('id', req.usuario.id)

    // A cobrança costuma existir logo após criar a assinatura; se ainda não apareceu,
    // devolvemos a URL de fatura da própria assinatura como fallback.
    const cobranca = await primeiraCobrancaDaAssinatura(assinatura.id)
    const urlPagamento = cobranca?.invoiceUrl ?? null

    if (!urlPagamento) {
      return res.status(502).json({ erro: 'Assinatura criada, mas o link de pagamento ainda não ficou pronto. Tente de novo em instantes.' })
    }

    res.status(201).json({ urlPagamento, valor, plano: planoId })
  } catch (erro) {
    if (erro instanceof AsaasNaoConfiguradoError) {
      return res.status(503).json({ erro: 'Pagamento indisponível no momento. Tente novamente mais tarde.' })
    }
    if (erro instanceof AsaasApiError) {
      // 400 do Asaas = dado do aluno inválido (CPF, etc.) → repassa a mensagem dele.
      return res.status(erro.status === 400 ? 400 : 502).json({ erro: erro.message })
    }
    console.error('[assinatura] erro no checkout:', erro)
    res.status(500).json({ erro: 'Não foi possível iniciar o pagamento.' })
  }
}

// GET /assinatura/status — estado da assinatura do aluno pro Frontend mostrar.
export async function status(req, res) {
  const { data: perfil } = await supabaseAdmin
    .from('profiles')
    .select('plano, plano_pendente, trial_expira_em, asaas_subscription_id')
    .eq('id', req.usuario.id)
    .single()

  res.json({
    plano: perfil?.plano ?? 'trial',
    planoPendente: perfil?.plano_pendente ?? null,
    temAssinatura: Boolean(perfil?.asaas_subscription_id),
    trialExpiraEm: perfil?.trial_expira_em ?? null,
    blackFriday: { ativa: ehNovembro(), percentual: BLACK_FRIDAY.percentual },
  })
}

// POST /assinatura/cancelar — cancela a recorrência no Asaas. O aluno mantém o acesso
// até o fim do período já pago (não rebaixamos o plano aqui; isso é decisão de negócio
// e pode evoluir pra agendar o downgrade na data de vencimento).
export async function cancelar(req, res) {
  const { data: perfil } = await supabaseAdmin
    .from('profiles')
    .select('asaas_subscription_id')
    .eq('id', req.usuario.id)
    .single()

  if (!perfil?.asaas_subscription_id) {
    return res.status(404).json({ erro: 'Nenhuma assinatura ativa encontrada.' })
  }

  try {
    await cancelarAssinatura(perfil.asaas_subscription_id)
    await supabaseAdmin.from('profiles').update({ plano_pendente: null }).eq('id', req.usuario.id)
    res.json({ cancelada: true })
  } catch (erro) {
    if (erro instanceof AsaasApiError) return res.status(502).json({ erro: erro.message })
    console.error('[assinatura] erro ao cancelar:', erro)
    res.status(500).json({ erro: 'Não foi possível cancelar a assinatura.' })
  }
}

// Eventos do Asaas que significam "pago/ativo" (libera o plano) e "não pago/cancelado"
// (não libera / rebaixa). Baseado nos webhooks de PAYMENT do Asaas.
const EVENTOS_CONFIRMA = new Set(['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED', 'PAYMENT_RECEIVED_IN_CASH'])
const EVENTOS_PERDA = new Set(['PAYMENT_OVERDUE', 'PAYMENT_DELETED', 'PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED'])

// POST /assinatura/webhook — chamado pelo PRÓPRIO Asaas (não pelo navegador do aluno),
// então NÃO passa pelo verificarSessao. Em vez disso validamos um token secreto que o
// Asaas envia no header (configurado no painel do Asaas e em ASAAS_WEBHOOK_TOKEN).
// É aqui — e só aqui — que o plano do aluno é efetivamente liberado.
export async function webhook(req, res) {
  const tokenEsperado = process.env.ASAAS_WEBHOOK_TOKEN
  const tokenRecebido = req.headers['asaas-access-token']
  if (!tokenEsperado || tokenRecebido !== tokenEsperado) {
    return res.status(401).json({ erro: 'Webhook não autorizado.' })
  }

  const evento = req.body?.event
  const pagamento = req.body?.payment
  const referencia = pagamento?.externalReference ?? ''
  const [userId, planoId] = referencia.split('::')

  // Sempre registra o evento recebido pra auditoria/conciliação, mesmo quando não há ação.
  await supabaseAdmin.from('payment_events').insert({
    user_id: userId || null,
    evento: evento ?? 'desconhecido',
    payment_id: pagamento?.id ?? null,
    plano: planoId || null,
    payload: req.body ?? {},
  })

  // Responde 200 cedo pra eventos sem referência/plano conhecidos (o Asaas reenviaria
  // em caso de erro; não queremos retries à toa por eventos que não nos dizem respeito).
  if (!userId || !PLANOS[planoId]) {
    return res.status(200).json({ ignorado: true })
  }

  if (EVENTOS_CONFIRMA.has(evento)) {
    await supabaseAdmin
      .from('profiles')
      .update({ plano: planoId, plano_pendente: null, trial_expira_em: null })
      .eq('id', userId)
  } else if (EVENTOS_PERDA.has(evento)) {
    // Pagamento não honrado: rebaixa pra trial expirado (dados preservados, acesso premium
    // bloqueado pelo RotaProtegida). Não apagamos nada.
    await supabaseAdmin
      .from('profiles')
      .update({ plano: 'trial', trial_expira_em: new Date().toISOString() })
      .eq('id', userId)
  }

  res.status(200).json({ ok: true })
}
