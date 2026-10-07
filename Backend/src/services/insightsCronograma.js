import { supabaseAdmin } from '../config/supabaseClient.js'

const CATEGORIAS_FLEXIVEIS = ['livre', 'refeicao', 'treino']
const SEGUNDOS_POR_HORA = 3600

function inicioSemanaAtual() {
  const hoje = new Date()
  const diaSemana = hoje.getDay()
  const inicio = new Date(hoje)
  inicio.setDate(hoje.getDate() - diaSemana)
  inicio.setHours(0, 0, 0, 0)
  return inicio
}

function duracaoBlocoHoras(horaInicio, horaFim) {
  const [hi, mi] = horaInicio.split(':').map(Number)
  const [hf, mf] = horaFim.split(':').map(Number)
  let minutos = hf * 60 + mf - (hi * 60 + mi)
  if (minutos <= 0) minutos += 24 * 60 // cruza meia-noite
  return minutos / 60
}

// Item 3 do prompt de correção: sugere reduzir blocos flexíveis (Livre, Refeição,
// Treino) quando a meta semanal de horas está em risco. NUNCA toca em Trabalho, Sono,
// Família ou Religião, e nunca aplica a sugestão sozinho — só gera texto + a lista de
// blocos candidatos, que o usuário aprova explicitamente em "Aplicar sugestão".
export async function gerarInsightCronograma(userId) {
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('horas_semanais_disponiveis')
    .eq('id', userId)
    .single()

  const metaSemanal = profile?.horas_semanais_disponiveis
  if (!metaSemanal) return { semMeta: true }

  const inicioSemana = inicioSemanaAtual()

  const { data: sessoesSemana } = await supabaseAdmin
    .from('study_sessions')
    .select('duracao_liquida_segundos')
    .eq('user_id', userId)
    .gte('iniciado_em', inicioSemana.toISOString())

  const horasEstudadas = (sessoesSemana ?? []).reduce((s, x) => s + x.duracao_liquida_segundos, 0) / SEGUNDOS_POR_HORA
  const deficit = metaSemanal - horasEstudadas

  if (deficit <= 0) {
    return { emRisco: false, horasEstudadas: Number(horasEstudadas.toFixed(1)), metaSemanal }
  }

  const { data: blocosFlexiveis } = await supabaseAdmin
    .from('availability_blocks')
    .select('id, dia_semana, hora_inicio, hora_fim, categoria')
    .eq('user_id', userId)
    .in('categoria', CATEGORIAS_FLEXIVEIS)

  const candidatos = (blocosFlexiveis ?? [])
    .map((b) => ({ ...b, duracaoHoras: duracaoBlocoHoras(b.hora_inicio, b.hora_fim) }))
    .sort((a, b) => b.duracaoHoras - a.duracaoHoras)

  const alvoMax = deficit * 0.8 // cobre até 80% do déficit, nunca 100%

  const selecionados = []
  let acumulado = 0
  for (const bloco of candidatos) {
    if (acumulado >= alvoMax) break
    selecionados.push(bloco)
    acumulado += bloco.duracaoHoras
  }

  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  const CATEGORIA_LABEL = { livre: 'Livre', refeicao: 'Refeição', treino: 'Treino' }

  function formatarHoras(h) {
    const horas = Math.floor(h)
    const minutos = Math.round((h - horas) * 60)
    if (horas === 0) return `${minutos}min`
    if (minutos === 0) return `${horas}h`
    return `${horas}h${minutos}min`
  }

  const partesTexto = selecionados.map(
    (b) => `${formatarHoras(b.duracaoHoras)} de "${CATEGORIA_LABEL[b.categoria]}" na ${DIAS[b.dia_semana]}`,
  )

  const mensagem =
    selecionados.length > 0
      ? `Você está ${formatarHoras(deficit)} abaixo da meta essa semana. Notei ${partesTexto.join(' e ')} — quer mover isso para estudo?`
      : `Você está ${formatarHoras(deficit)} abaixo da meta essa semana, mas não encontrei blocos flexíveis (Livre, Refeição, Treino) suficientes na sua agenda para sugerir uma troca.`

  return {
    emRisco: true,
    horasEstudadas: Number(horasEstudadas.toFixed(1)),
    metaSemanal,
    deficitHoras: Number(deficit.toFixed(1)),
    mensagem,
    blocosSugeridos: selecionados.map((b) => ({
      id: b.id,
      diaSemana: b.dia_semana,
      horaInicio: b.hora_inicio,
      horaFim: b.hora_fim,
      categoria: b.categoria,
      duracaoHoras: Number(b.duracaoHoras.toFixed(2)),
    })),
  }
}

// Aplica a sugestão: só os blocos explicitamente passados (o usuário pode desmarcar
// algum antes de confirmar) viram categoria "estudo". Nunca mexe em blocos fora da
// lista de categorias flexíveis — validado de novo aqui, não só no cálculo do insight.
export async function aplicarSugestaoCronograma(userId, blocoIds) {
  const { data: blocos } = await supabaseAdmin
    .from('availability_blocks')
    .select('id, categoria')
    .eq('user_id', userId)
    .in('id', blocoIds)

  const idsValidos = (blocos ?? []).filter((b) => CATEGORIAS_FLEXIVEIS.includes(b.categoria)).map((b) => b.id)

  if (idsValidos.length === 0) return { atualizados: 0 }

  await supabaseAdmin.from('availability_blocks').update({ categoria: 'estudo' }).in('id', idsValidos)

  return { atualizados: idsValidos.length }
}
