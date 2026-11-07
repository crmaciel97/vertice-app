import { supabaseAdmin } from '../config/supabaseClient.js'
import { MODELOS_ESTUDO, obterConfiguracaoModelo, analisarViabilidade } from '../services/modelosEstudo.js'
import { gerarAgendaAutomatica, prevVerAgenda } from '../services/geradorAgenda.js'

// Pontos de cobertura que ainda faltam no edital (cada item vale 3: teoria/questões/
// revisão) — base pra análise de viabilidade do prazo.
async function pontosRestantesDoEdital(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()
  if (!syllabus) return { pontosRestantes: 0, totalItens: 0 }

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('syllabus_items(teoria_feita, questoes_feitas, revisao_feita)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  const itens = (materias ?? []).flatMap((m) => m.syllabus_items ?? [])
  const pontosTotais = itens.length * 3
  const pontosFeitos = itens.reduce(
    (s, i) => s + (i.teoria_feita ? 1 : 0) + (i.questoes_feitas ? 1 : 0) + (i.revisao_feita ? 1 : 0),
    0,
  )
  return { pontosRestantes: Math.max(0, pontosTotais - pontosFeitos), totalItens: itens.length }
}

// DELETE /modelos-estudo/agenda-estudo — limpa TODOS os blocos de estudo do aluno
// (inclusive protegidos), dando um recomeço garantido. Usado pelo botão "Limpar agenda
// de estudos" no Cronograma — o aluno pediu um jeito 100% confiável de zerar e remontar.
// Não toca nas outras categorias (sono, trabalho, refeição, treino, livre).
export async function limparAgendaEstudo(req, res) {
  const { data, error } = await supabaseAdmin
    .from('availability_blocks')
    .delete()
    .eq('user_id', req.usuario.id)
    .eq('categoria', 'estudo')
    .select('id')
  if (error) return res.status(500).json({ erro: error.message })
  res.json({ blocosRemovidos: data?.length ?? 0 })
}

// POST /modelos-estudo/viabilidade — recebe horas/semana, prazo (meses) e o modelo
// escolhido; responde se dá tempo de fechar o edital e, se não, quantas horas/semana e
// qual modelo seriam necessários. É o aviso pedido pelo usuário antes de montar a agenda.
export async function analisarViabilidadeAgenda(req, res) {
  const { targetExamId, horasSemana, prazoMeses, modeloEscolhido } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { pontosRestantes, totalItens } = await pontosRestantesDoEdital(req.usuario.id, targetExamId)
  if (totalItens === 0) return res.json({ semEdital: true })

  const analise = analisarViabilidade({
    pontosRestantes,
    horasSemana: Number(horasSemana),
    prazoMeses: Number(prazoMeses),
    modeloEscolhido,
  })
  res.json({ ...analise, totalItens })
}

// Lista os 4 modelos disponíveis com seus parâmetros — alimenta a tela de escolha.
export async function listarModelos(req, res) {
  res.json(MODELOS_ESTUDO)
}

export async function obterModeloAtual(req, res) {
  const { data, error } = await supabaseAdmin.from('profiles').select('modelo_estudo').eq('id', req.usuario.id).single()
  if (error) return res.status(500).json({ erro: error.message })
  res.json({ modeloEstudo: data.modelo_estudo, configuracao: obterConfiguracaoModelo(data.modelo_estudo) })
}

// Troca o modelo de estudo do usuário.
//
// Pedido do usuário: ao TROCAR de opção (ex.: de intermediário para avançado, ou para
// manual), o cronograma automático antigo deve ser APAGADO para não misturar a
// distribuição de um nível com a de outro. Apagamos apenas os blocos que o próprio
// gerador criou (gerado_automaticamente = true); blocos manuais do aluno e blocos
// protegidos (refeição, trabalho, translado) são preservados.
export async function definirModelo(req, res) {
  const { modeloEstudo } = req.body
  if (!Object.keys(MODELOS_ESTUDO).includes(modeloEstudo)) {
    return res.status(400).json({ erro: `modeloEstudo deve ser um de: ${Object.keys(MODELOS_ESTUDO).join(', ')}.` })
  }

  // Modelo atual, para saber se de fato houve troca.
  const { data: atual } = await supabaseAdmin
    .from('profiles')
    .select('modelo_estudo')
    .eq('id', req.usuario.id)
    .single()

  const houveTroca = atual?.modelo_estudo !== modeloEstudo
  let blocosRemovidos = 0

  if (houveTroca) {
    // Limpa o cronograma anterior ao trocar de modelo. Removemos TODOS os blocos de
    // ESTUDO não-protegidos (não só os com a flag gerado_automaticamente=true): blocos
    // antigos criados antes dessa flag existir, ou gravados sem ela, ficavam presos e
    // reapareciam a cada troca mesmo sem intervenção manual — era o bug relatado.
    // Preservamos os protegidos (refeição/trabalho) e as outras categorias que o aluno
    // montou à mão (sono, treino, etc.).
    const { data: removidos, error: erroDel } = await supabaseAdmin
      .from('availability_blocks')
      .delete()
      .eq('user_id', req.usuario.id)
      .eq('categoria', 'estudo')
      .select('id')
    if (erroDel) return res.status(500).json({ erro: erroDel.message })
    blocosRemovidos = removidos?.length ?? 0
  }

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update({ modelo_estudo: modeloEstudo, atualizado_em: new Date().toISOString() })
    .eq('id', req.usuario.id)
    .select('modelo_estudo')
    .single()

  if (error) return res.status(500).json({ erro: error.message })

  const config = obterConfiguracaoModelo(data.modelo_estudo)
  res.json({
    modeloEstudo: data.modelo_estudo,
    configuracao: config,
    cronogramaLimpo: houveTroca,
    blocosRemovidos,
    // Sinaliza ao front: modelos automáticos devem oferecer gerar a nova agenda já.
    precisaRegenerar: houveTroca && config.automatico,
  })
}

// Marca/desmarca um bloco existente do Cronograma como "protegido" (intocável pelo
// gerador automático) — chamado antes de gerar a agenda, pro aluno escolher quais
// horários de refeição/translado/etc. nunca podem virar "Estudo".
export async function definirProtegido(req, res) {
  const { protegido } = req.body
  const { data, error } = await supabaseAdmin
    .from('availability_blocks')
    .update({ protegido: !!protegido })
    .eq('id', req.params.id)
    .eq('user_id', req.usuario.id)
    .select()
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// PUT /modelos-estudo/preferencias-horario — as perguntas do coach antes de gerar a
// agenda automática (a que horas o aluno de fato começa/termina de estudar no dia, se
// sábado/domingo entram no pool de slots). Ver migração 012.
export async function definirPreferenciasHorario(req, res) {
  const { horaInicioEstudo, horaFimEstudo, incluirFimDeSemana, horaInicioEstudoFds, horaFimEstudoFds } = req.body

  const atualizacao = {}
  if (horaInicioEstudo !== undefined) atualizacao.hora_inicio_estudo = horaInicioEstudo
  if (horaFimEstudo !== undefined) atualizacao.hora_fim_estudo = horaFimEstudo
  if (incluirFimDeSemana !== undefined) atualizacao.incluir_fim_de_semana = !!incluirFimDeSemana
  // Janela de fim de semana (opcional): null/'' limpa e faz o gerador reusar a de dia útil.
  if (horaInicioEstudoFds !== undefined) atualizacao.hora_inicio_estudo_fds = horaInicioEstudoFds || null
  if (horaFimEstudoFds !== undefined) atualizacao.hora_fim_estudo_fds = horaFimEstudoFds || null

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(atualizacao)
    .eq('id', req.usuario.id)
    .select('hora_inicio_estudo, hora_fim_estudo, incluir_fim_de_semana, hora_inicio_estudo_fds, hora_fim_estudo_fds')
    .single()

  if (error) return res.status(500).json({ erro: error.message })
  res.json(data)
}

// GET /modelos-estudo/pre-visualizar?targetExamId=...&horasSemanais=...
// Chamado ANTES de gerar: mostra quantas horas a meta pede e se os horários já
// bloqueados (protegidos) deixam espaço suficiente — pra avisar o conflito antes do
// aluno confirmar, não depois de já ter sobrescrito o Cronograma.
export async function preVisualizarAgenda(req, res) {
  const { targetExamId, horasSemanais } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: profile } = await supabaseAdmin.from('profiles').select('modelo_estudo').eq('id', req.usuario.id).single()

  try {
    const resultado = await prevVerAgenda(
      req.usuario.id,
      targetExamId,
      profile?.modelo_estudo,
      horasSemanais !== undefined ? Number(horasSemanais) : undefined,
    )
    res.json(resultado)
  } catch (erro) {
    res.status(422).json({ erro: erro.message })
  }
}

// POST /modelos-estudo/gerar-agenda — distribui blocos de "Estudo" no Cronograma
// proporcionalmente ao peso de cada matéria no edital, respeitando os blocos
// protegidos. Só funciona para modelos != manual. horasSemanais é opcional — se não
// vier, usa o que já está salvo no profile (compatibilidade com o fluxo antigo).
export async function gerarAgenda(req, res) {
  const { targetExamId, horasSemanais } = req.body
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: profile } = await supabaseAdmin.from('profiles').select('modelo_estudo').eq('id', req.usuario.id).single()

  try {
    const resultado = await gerarAgendaAutomatica(req.usuario.id, targetExamId, profile?.modelo_estudo, horasSemanais)

    if (horasSemanais !== undefined) {
      await supabaseAdmin.from('profiles').update({ horas_semanais_disponiveis: horasSemanais }).eq('id', req.usuario.id)
    }

    res.json(resultado)
  } catch (erro) {
    res.status(422).json({ erro: erro.message })
  }
}
