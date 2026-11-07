import { supabaseAdmin } from '../config/supabaseClient.js'
import { obterConfiguracaoModelo } from './modelosEstudo.js'

// Faixa de horário plausível de estudo — por padrão 06h-23h, mas o coach pergunta ao
// aluno (onboarding ou ajuste no Cronograma) a que horas ele de fato começa/termina de
// estudar, e se sábado/domingo entram no pool. Ver migração 012
// (profiles.hora_inicio_estudo/hora_fim_estudo/incluir_fim_de_semana).
function gerarHorasDoDia(horaInicio, horaFim) {
  const inicio = Number((horaInicio ?? '06:00').slice(0, 2))
  const fim = Number((horaFim ?? '23:00').slice(0, 2))
  const horas = []
  for (let h = inicio; h <= fim; h++) horas.push(`${String(h).padStart(2, '0')}:00`)
  return horas
}

const DIAS_COM_FIM_DE_SEMANA = [0, 1, 2, 3, 4, 5, 6] // domingo..sábado
const DIAS_SEM_FIM_DE_SEMANA = [1, 2, 3, 4, 5] // só dias úteis

// Monta a lista de slots de 1h livres (não-protegidos) da semana, varrendo HORA como
// loop externo e DIA como interno — isso espalha os slots ao longo dos 7 dias em vez
// de esgotar um dia inteiro antes de passar pro próximo. Bug anterior: dia como loop
// externo fazia o gerador consumir só domingo+segunda quando a meta de horas era
// baixa, já que ele parava assim que atingia a quantidade necessária de blocos.
const EH_FIM_DE_SEMANA = (dia) => dia === 0 || dia === 6

function listarSlotsLivres(blocosExistentes, preferencias = {}) {
  const protegidos = new Set(
    (blocosExistentes ?? []).filter((b) => b.protegido).map((b) => `${b.dia_semana}-${b.hora_inicio.slice(0, 5)}`),
  )

  // Janela de horário: a de fim de semana pode ser diferente da de dia útil (o aluno
  // costuma ter outra rotina no sábado/domingo). Quando as horas de FDS não foram
  // definidas, reusa a janela de dia de semana.
  const horasDiaUtil = gerarHorasDoDia(preferencias.horaInicioEstudo, preferencias.horaFimEstudo)
  const temJanelaFds = preferencias.horaInicioEstudoFds || preferencias.horaFimEstudoFds
  const horasFimDeSemana = temJanelaFds
    ? gerarHorasDoDia(
        preferencias.horaInicioEstudoFds ?? preferencias.horaInicioEstudo,
        preferencias.horaFimEstudoFds ?? preferencias.horaFimEstudo,
      )
    : horasDiaUtil
  const dias = preferencias.incluirFimDeSemana === false ? DIAS_SEM_FIM_DE_SEMANA : DIAS_COM_FIM_DE_SEMANA

  // Varre por "faixa de hora" externa pra espalhar os slots ao longo dos dias, mas cada
  // dia só oferece a hora se ela cabe na janela daquele tipo de dia (útil x FDS).
  const todasHoras = Array.from(new Set([...horasDiaUtil, ...horasFimDeSemana])).sort()
  const slots = []
  for (const hora of todasHoras) {
    for (const dia of dias) {
      const horasDesteDia = EH_FIM_DE_SEMANA(dia) ? horasFimDeSemana : horasDiaUtil
      if (horasDesteDia.includes(hora) && !protegidos.has(`${dia}-${hora}`)) slots.push({ dia, hora })
    }
  }
  return slots
}

async function buscarPreferenciasHorario(userId) {
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('hora_inicio_estudo, hora_fim_estudo, incluir_fim_de_semana, hora_inicio_estudo_fds, hora_fim_estudo_fds')
    .eq('id', userId)
    .single()

  return {
    horaInicioEstudo: profile?.hora_inicio_estudo,
    horaFimEstudo: profile?.hora_fim_estudo,
    incluirFimDeSemana: profile?.incluir_fim_de_semana,
    horaInicioEstudoFds: profile?.hora_inicio_estudo_fds,
    horaFimEstudoFds: profile?.hora_fim_estudo_fds,
  }
}

async function buscarMateriasDoEdital(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) throw new Error('Cadastre o edital deste concurso antes de gerar a agenda automática.')

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('id, nome, peso_edital')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)
    .order('ordem', { ascending: true })

  if (!materias || materias.length === 0) {
    throw new Error('Cadastre ao menos uma matéria no edital antes de gerar a agenda automática.')
  }

  return materias
}

// Pré-visualização chamada ANTES de gerar: mostra quantas horas a meta do modelo
// pede, quantos slots livres (não-protegidos) existem na semana, e se os horários já
// bloqueados pelo aluno deixam espaço suficiente — pra avisar o conflito antes de
// gerar, não depois.
export async function prevVerAgenda(userId, targetExamId, modeloEstudo, horasSemanaisDesejadas) {
  const config = obterConfiguracaoModelo(modeloEstudo)
  if (!config.automatico) throw new Error('Modelo de estudo "manual" não gera agenda automática.')

  await buscarMateriasDoEdital(userId, targetExamId) // valida que há edital/matérias

  const [{ data: blocosExistentes }, preferencias] = await Promise.all([
    supabaseAdmin.from('availability_blocks').select('*').eq('user_id', userId),
    buscarPreferenciasHorario(userId),
  ])
  const slotsLivres = listarSlotsLivres(blocosExistentes, preferencias)
  const horasProtegidas = (blocosExistentes ?? []).filter((b) => b.protegido).length

  const horasSemanais = horasSemanaisDesejadas ?? config.faixaHoras.min

  return {
    horasSemanais,
    horasProtegidas,
    slotsLivresDisponiveis: slotsLivres.length,
    conflito: slotsLivres.length < horasSemanais,
    horasFaltantes: Math.max(0, horasSemanais - slotsLivres.length),
  }
}

// Gera os blocos de "Estudo" do Cronograma automaticamente, distribuindo o tempo entre
// matérias proporcionalmente ao peso delas no edital (Pareto, mesmo princípio do fator
// pesoEdital do Motor Vértice) e alternando matérias entre dias (interleaving — Rohrer &
// Taylor) em vez de empilhar a mesma matéria em blocos longos.
//
// NUNCA sobrescreve um bloco marcado como protegido (horário intocável que o aluno
// definiu, ex: refeição, translado). Só sobrescreve blocos vazios ou blocos que o
// próprio gerador criou numa rodada anterior (gerado_automaticamente = true) — blocos
// que o aluno preencheu manualmente (Trabalho, Sono etc.) e não marcou como protegido
// também podem ser sobrescritos, conforme decisão do usuário, mas blocos protegidos
// nunca.
export async function gerarAgendaAutomatica(userId, targetExamId, modeloEstudo, horasSemanaisDesejadas) {
  const config = obterConfiguracaoModelo(modeloEstudo)
  if (!config.automatico) throw new Error('Modelo de estudo "manual" não gera agenda automática.')

  const materias = await buscarMateriasDoEdital(userId, targetExamId)

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('horas_semanais_disponiveis, hora_inicio_estudo, hora_fim_estudo, incluir_fim_de_semana, hora_inicio_estudo_fds, hora_fim_estudo_fds')
    .eq('id', userId)
    .single()

  const horasSemanais = horasSemanaisDesejadas ?? profile?.horas_semanais_disponiveis ?? config.faixaHoras.min

  // 1) blocos existentes. Regra de limpeza (corrigida):
  //    - TODO bloco de ESTUDO é removido, mesmo protegido — a agenda de estudo é sempre
  //      remontada do zero. Era isso que faltava: blocos de estudo antigos/protegidos
  //      ficavam presos e reapareciam sempre iguais, sem o gerador conseguir substituí-los.
  //    - Blocos de OUTRAS categorias (sono, trabalho, refeição, treino, livre): os
  //      protegidos são mantidos (horário intocável do aluno); os não-protegidos liberam
  //      o horário pra virar estudo.
  const { data: blocosExistentes } = await supabaseAdmin.from('availability_blocks').select('*').eq('user_id', userId)
  const idsParaRemover = (blocosExistentes ?? [])
    .filter((b) => b.categoria === 'estudo' || !b.protegido)
    .map((b) => b.id)
  // Pro cálculo de slots livres, só os blocos PROTEGIDOS de outras categorias ocupam
  // horário (os de estudo vão todos sair). Assim os horários dos estudos antigos voltam
  // a ficar disponíveis para a nova geração.
  const blocosQueOcupamHorario = (blocosExistentes ?? []).filter((b) => b.protegido && b.categoria !== 'estudo')
  const slotsDisponiveis = listarSlotsLivres(blocosQueOcupamHorario, {
    horaInicioEstudo: profile?.hora_inicio_estudo,
    horaFimEstudo: profile?.hora_fim_estudo,
    incluirFimDeSemana: profile?.incluir_fim_de_semana,
    horaInicioEstudoFds: profile?.hora_inicio_estudo_fds,
    horaFimEstudoFds: profile?.hora_fim_estudo_fds,
  })

  // 2) distribui horas proporcionalmente ao peso_edital de cada matéria (Pareto —
  // mesmo princípio do fator pesoEdital do Motor Vértice).
  const pesoTotal = materias.reduce((s, m) => s + (m.peso_edital ?? 1), 0)
  const blocosNecessarios = Math.min(Math.round(horasSemanais), slotsDisponiveis.length)

  const metaBlocosPorMateria = materias.map((m) => ({
    materiaId: m.id,
    meta: Math.max(1, Math.round((blocosNecessarios * (m.peso_edital ?? 1)) / pesoTotal)),
    alocados: 0,
  }))

  // 3) interleaving: percorre os slots já espalhados por dia (ver listarSlotsLivres),
  // alternando a matéria a cada bloco alocado (round-robin ponderado) em vez de
  // preencher uma matéria inteira antes de passar pra próxima.
  //
  // tipo_atividade agora é preenchido de verdade (antes ficava sempre null, apesar da
  // coluna existir desde a migração 006): a proporção teoria/prática do modelo decide
  // se o N-ésimo bloco de uma matéria é 'teoria' ou 'questoes', e a cada ~7 blocos
  // reserva 1 de 'revisao' — aproximação de simuladosPorSemana/intervalo de revisão
  // sem precisar de um agendamento tão granular quanto dias exatos.
  const novosBlocos = []
  // Começa a distribuição por uma matéria aleatória a cada geração: além de deixar o
  // interleaving menos engessado, faz a agenda REGERADA ficar visivelmente diferente da
  // anterior — assim o aluno percebe que ela foi de fato refeita (e não "travada").
  let indiceMateria = metaBlocosPorMateria.length > 0 ? Math.floor(Math.random() * metaBlocosPorMateria.length) : 0

  for (const slot of slotsDisponiveis) {
    if (novosBlocos.length >= blocosNecessarios) break

    // acha a próxima matéria (em round-robin) que ainda não atingiu sua meta
    let materiaEscolhida = null
    for (let i = 0; i < metaBlocosPorMateria.length; i++) {
      const candidata = metaBlocosPorMateria[(indiceMateria + i) % metaBlocosPorMateria.length]
      if (candidata.alocados < candidata.meta) {
        materiaEscolhida = candidata
        indiceMateria = (indiceMateria + i + 1) % metaBlocosPorMateria.length
        break
      }
    }
    // Se todas as matérias já bateram a meta mas ainda faltam blocos pra completar as
    // horas pedidas (acontece quando o arredondamento das metas soma menos que o total),
    // continua distribuindo em round-robin simples — assim NENHUM bloco de estudo fica
    // sem matéria/disciplina (pedido do usuário: todo bloco de estudo tem que vir do
    // edital, não pode sobrar "Estudo" solto).
    if (!materiaEscolhida) {
      materiaEscolhida = metaBlocosPorMateria[indiceMateria % metaBlocosPorMateria.length]
      indiceMateria = (indiceMateria + 1) % metaBlocosPorMateria.length
    }

    // tipo de atividade deste bloco: a cada 7º bloco geral vira revisão (frequência
    // aproximada de 1x/semana, independente da matéria); senão, segue a proporção
    // teoria/prática do modelo, decidida pela posição relativa dentro da meta da
    // própria matéria (primeiros blocos = teoria, últimos = prática — faz sentido
    // estudar a base antes de praticar questões daquele assunto).
    let tipoAtividade
    if (novosBlocos.length > 0 && novosBlocos.length % 7 === 6) {
      tipoAtividade = 'revisao'
    } else {
      const progressoNaMateria = materiaEscolhida.alocados / materiaEscolhida.meta
      tipoAtividade = progressoNaMateria <= config.proporcaoTeoria ? 'teoria' : 'questoes'
    }

    materiaEscolhida.alocados += 1
    const [h, m] = slot.hora.split(':').map(Number)
    const fim = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`

    novosBlocos.push({
      user_id: userId,
      dia_semana: slot.dia,
      hora_inicio: slot.hora,
      hora_fim: fim,
      categoria: 'estudo',
      syllabus_subject_id: materiaEscolhida.materiaId,
      tipo_atividade: tipoAtividade,
      gerado_automaticamente: true,
      protegido: false,
    })
  }

  // 4) aplica: remove os blocos antigos não-protegidos e insere os novos.
  if (idsParaRemover.length > 0) {
    await supabaseAdmin.from('availability_blocks').delete().in('id', idsParaRemover)
  }

  if (novosBlocos.length > 0) {
    const { error } = await supabaseAdmin.from('availability_blocks').insert(novosBlocos)
    if (error) throw new Error(error.message)
  }

  return {
    blocosGerados: novosBlocos.length,
    horasSemanais,
    horasFaltantes: Math.max(0, Math.round(horasSemanais) - slotsDisponiveis.length),
    distribuicaoPorMateria: metaBlocosPorMateria.map((m) => ({
      materiaId: m.materiaId,
      nome: materias.find((mm) => mm.id === m.materiaId)?.nome,
      horasAlocadas: m.alocados,
    })),
  }
}
