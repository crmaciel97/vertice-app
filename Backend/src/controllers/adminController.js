import { supabaseAdmin } from '../config/supabaseClient.js'

// Painel de Admin (pedido do usuário, uso exclusivo dele): relatório de planos, CRUD de
// usuários (criar/congelar/editar/excluir), cupons de desconto, liberar acesso completo
// sem pagamento. Não há gateway de pagamento real integrado — "relatório de pagamento"
// aqui é baseado no que já existe (distribuição por plano, uso de créditos de IA), sem
// dados financeiros reais.

// GET /admin/relatorio — visão geral: quantos usuários por plano, uso de créditos.
export async function obterRelatorio(req, res) {
  const { data: profiles } = await supabaseAdmin.from('profiles').select('plano, onboarding_concluido, criado_em')

  const porPlano = {}
  for (const p of profiles ?? []) {
    porPlano[p.plano] = (porPlano[p.plano] ?? 0) + 1
  }

  const hoje = new Date()
  const ha30Dias = new Date(hoje.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const novosUltimos30Dias = (profiles ?? []).filter((p) => p.criado_em >= ha30Dias).length

  const { data: usoIa } = await supabaseAdmin
    .from('ai_usage_monthly')
    .select('creditos_usados, periodo_referencia')
    .order('periodo_referencia', { ascending: false })
    .limit(500)

  const periodoAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`
  const creditosUsadosMesAtual = (usoIa ?? [])
    .filter((u) => u.periodo_referencia === periodoAtual)
    .reduce((s, u) => s + u.creditos_usados, 0)

  res.json({
    totalUsuarios: (profiles ?? []).length,
    onboardingConcluido: (profiles ?? []).filter((p) => p.onboarding_concluido).length,
    novosUltimos30Dias,
    porPlano,
    creditosUsadosMesAtual,
  })
}

// GET /admin/usuarios?busca=&plano= — lista com filtro simples por e-mail/nome e plano.
export async function listarUsuarios(req, res) {
  const { busca, plano } = req.query

  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
  let usuarios = authUsers?.users ?? []

  if (busca) {
    const termo = busca.toLowerCase()
    usuarios = usuarios.filter((u) => u.email?.toLowerCase().includes(termo))
  }

  const ids = usuarios.map((u) => u.id)
  const { data: profiles } = await supabaseAdmin.from('profiles').select('*').in('id', ids.length > 0 ? ids : ['00000000-0000-0000-0000-000000000000'])
  const profilePorId = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]))

  let resultado = usuarios.map((u) => ({
    id: u.id,
    email: u.email,
    criadoEm: u.created_at,
    congelado: !!u.banned_until && new Date(u.banned_until) > new Date(),
    perfil: profilePorId[u.id] ?? null,
  }))

  if (plano) resultado = resultado.filter((u) => u.perfil?.plano === plano)

  resultado.sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm))

  res.json(resultado)
}

// PUT /admin/usuarios/:id — edita plano/role/dados do profile. Também é o caminho pra
// "habilitar acesso completo sem pagamento": mudar plano pra 'elite' direto.
export async function editarUsuario(req, res) {
  const { plano, role, nomeCompleto, horasSemanaisDisponiveis, deveTrocarSenha } = req.body

  const atualizacao = { atualizado_em: new Date().toISOString() }
  if (plano !== undefined) atualizacao.plano = plano
  if (role !== undefined) atualizacao.role = role
  if (nomeCompleto !== undefined) atualizacao.nome_completo = nomeCompleto
  if (horasSemanaisDisponiveis !== undefined) atualizacao.horas_semanais_disponiveis = horasSemanaisDisponiveis
  if (deveTrocarSenha !== undefined) atualizacao.deve_trocar_senha = !!deveTrocarSenha

  const { data, error } = await supabaseAdmin.from('profiles').update(atualizacao).eq('id', req.params.id).select().single()
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// PUT /admin/usuarios/:id/congelar — bloqueia login via Supabase Auth ban_duration.
// body: { congelar: true|false }
export async function congelarUsuario(req, res) {
  const { congelar } = req.body

  const { data, error } = await supabaseAdmin.auth.admin.updateUserById(req.params.id, {
    ban_duration: congelar ? '876000h' : 'none', // ~100 anos ou remove o ban
  })

  if (error) return res.status(500).json({ erro: error.message })
  res.json({ id: data.user.id, congelado: !!congelar })
}

// DELETE /admin/usuarios/:id — remove a conta por completo (auth.users cascateia pra
// todas as tabelas via on delete cascade já configurado no schema).
export async function excluirUsuario(req, res) {
  const { error } = await supabaseAdmin.auth.admin.deleteUser(req.params.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

// POST /admin/usuarios — cria conta com e-mail + senha temporária definida pelo admin.
// O e-mail já sai confirmado (email_confirm: true) para o usuário conseguir logar
// imediatamente sem precisar de SMTP configurado. O campo deve_trocar_senha em profiles
// sinaliza que a primeira coisa que o usuário deve fazer é trocar a senha.
export async function criarUsuario(req, res) {
  const { email, senhaTemporaria, plano, nomeCompleto } = req.body

  if (!email || !senhaTemporaria) {
    return res.status(400).json({ erro: 'e-mail e senhaTemporaria são obrigatórios.' })
  }
  if (senhaTemporaria.length < 6) {
    return res.status(400).json({ erro: 'A senha temporária precisa ter pelo menos 6 caracteres.' })
  }

  const planosValidos = ['trial', 'essencial', 'performance', 'elite']
  const planoEfetivo = planosValidos.includes(plano) ? plano : 'trial'

  // Cria o usuário no Supabase Auth já com e-mail confirmado
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: senhaTemporaria,
    email_confirm: true,
    user_metadata: { nome_completo: nomeCompleto ?? '' },
  })

  if (authError) {
    const msg = authError.message.includes('already registered') || authError.message.includes('already exists')
      ? 'Este e-mail já está cadastrado.'
      : authError.message
    return res.status(400).json({ erro: msg })
  }

  const userId = authData.user.id

  // Atualiza o profile com plano e flag de senha temporária
  await supabaseAdmin
    .from('profiles')
    .update({
      plano: planoEfetivo,
      nome_completo: nomeCompleto ?? null,
      deve_trocar_senha: true,
      atualizado_em: new Date().toISOString(),
    })
    .eq('id', userId)

  res.status(201).json({ id: userId, email, plano: planoEfetivo })
}

// --- Cupons ---

export async function listarCupons(req, res) {
  const { data, error } = await supabaseAdmin.from('coupons').select('*').order('criado_em', { ascending: false })
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function criarCupom(req, res) {
  const { codigo, descricao, percentualDesconto, planoLiberado, usosMaximos, expiraEm } = req.body
  if (!codigo) return res.status(400).json({ erro: 'codigo é obrigatório.' })

  const { data, error } = await supabaseAdmin
    .from('coupons')
    .insert({
      codigo: codigo.trim().toUpperCase(),
      descricao: descricao ?? null,
      percentual_desconto: percentualDesconto ?? null,
      plano_liberado: planoLiberado ?? null,
      usos_maximos: usosMaximos ?? null,
      expira_em: expiraEm ?? null,
      criado_por: req.usuario.id,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.status(201).json(data)
}

export async function atualizarCupom(req, res) {
  const { ativo } = req.body
  const { data, error } = await supabaseAdmin.from('coupons').update({ ativo: !!ativo }).eq('id', req.params.id).select().single()
  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

export async function removerCupom(req, res) {
  const { error } = await supabaseAdmin.from('coupons').delete().eq('id', req.params.id)
  if (error) return res.status(500).json({ erro: error.message })
  res.status(204).send()
}

// POST /admin/cupons/:id/aplicar — aplica manualmente a um usuário (admin resgatando
// em nome dele), liberando o plano do cupom direto. Diferente de um resgate feito pelo
// próprio usuário (que exigiria uma rota pública com validação de limite/expiração) —
// aqui é sempre uma ação administrativa explícita.
export async function aplicarCupom(req, res) {
  const { userId } = req.body
  if (!userId) return res.status(400).json({ erro: 'userId é obrigatório.' })

  const { data: cupom } = await supabaseAdmin.from('coupons').select('*').eq('id', req.params.id).single()
  if (!cupom || !cupom.ativo) return res.status(404).json({ erro: 'Cupom não encontrado ou inativo.' })
  if (cupom.expira_em && new Date(cupom.expira_em) < new Date()) return res.status(422).json({ erro: 'Cupom expirado.' })
  if (cupom.usos_maximos && cupom.usos_atuais >= cupom.usos_maximos) {
    return res.status(422).json({ erro: 'Cupom atingiu o limite de usos.' })
  }

  const { error: erroResgate } = await supabaseAdmin.from('coupon_redemptions').insert({ coupon_id: cupom.id, user_id: userId })
  if (erroResgate) return res.status(422).json({ erro: 'Este usuário já usou este cupom.' })

  await supabaseAdmin.from('coupons').update({ usos_atuais: cupom.usos_atuais + 1 }).eq('id', cupom.id)

  if (cupom.plano_liberado) {
    await supabaseAdmin.from('profiles').update({ plano: cupom.plano_liberado }).eq('id', userId)
  }

  res.json({ aplicado: true, planoLiberado: cupom.plano_liberado })
}
