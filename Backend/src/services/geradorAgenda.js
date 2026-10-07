import { supabaseAdmin } from '../config/supabaseClient.js'
import { obterConfiguracaoModelo } from './modelosEstudo.js'

const HORAS_DO_DIA = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
const DIAS = [0, 1, 2, 3, 4, 5, 6] // domingo..sábado, igual ao resto do app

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
export async function gerarAgendaAutomatica(userId, targetExamId, modeloEstudo) {
  const config = obterConfiguracaoModelo(modeloEstudo)
  if (!config.automatico) throw new Error('Modelo de estudo "manual" não gera agenda automática.')

  const { data: profile } = await supabaseAdmin.from('profiles').select('horas_semanais_disponiveis').eq('id', userId).single()
  const horasSemanais = profile?.horas_semanais_disponiveis ?? config.faixaHoras.min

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

  // 1) blocos existentes: protegidos nunca são tocados; o resto (vazio ou gerado
  // automaticamente antes) vira "disponível" pra nova geração.
  const { data: blocosExistentes } = await supabaseAdmin.from('availability_blocks').select('*').eq('user_id', userId)

  const protegidos = new Set((blocosExistentes ?? []).filter((b) => b.protegido).map((b) => `${b.dia_semana}-${b.hora_inicio.slice(0, 5)}`))
  const idsParaRemover = (blocosExistentes ?? []).filter((b) => !b.protegido).map((b) => b.id)

  const slotsDisponiveis = []
  for (const dia of DIAS) {
    for (const hora of HORAS_DO_DIA) {
      if (!protegidos.has(`${dia}-${hora}`)) slotsDisponiveis.push({ dia, hora })
    }
  }

  // 2) distribui horas proporcionalmente ao peso_edital de cada matéria (Pareto —
  // mesmo princípio do fator pesoEdital do Motor Vértice).
  const pesoTotal = materias.reduce((s, m) => s + (m.peso_edital ?? 1), 0)
  const blocosNecessarios = Math.min(Math.round(horasSemanais), slotsDisponiveis.length)

  const metaBlocosPorMateria = materias.map((m) => ({
    materiaId: m.id,
    meta: Math.max(1, Math.round((blocosNecessarios * (m.peso_edital ?? 1)) / pesoTotal)),
    alocados: 0,
  }))

  // 3) interleaving: percorre os slots em ordem de dia, alternando a matéria a cada
  // bloco alocado (round-robin ponderado) em vez de preencher uma matéria inteira
  // antes de passar pra próxima — evita "segunda inteira só Direito Administrativo".
  const novosBlocos = []
  let indiceMateria = 0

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
    if (!materiaEscolhida) break // todas as matérias já atingiram a meta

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
    distribuicaoPorMateria: metaBlocosPorMateria.map((m) => ({
      materiaId: m.materiaId,
      nome: materias.find((mm) => mm.id === m.materiaId)?.nome,
      horasAlocadas: m.alocados,
    })),
  }
}
