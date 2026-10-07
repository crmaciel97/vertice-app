import { supabaseAdmin } from '../config/supabaseClient.js'

const MS_POR_DIA = 1000 * 60 * 60 * 24

// Item 12 do feedback: compara o que o usuário PLANEJOU no Cronograma (blocos de
// categoria "estudo" em availability_blocks) com o que ele de fato ESTUDOU
// (study_sessions reais), e gera insights em linguagem simples sobre a diferença.
export async function calcularPlanejadoXRealizado(userId) {
  const { data: blocosEstudo } = await supabaseAdmin
    .from('availability_blocks')
    .select('dia_semana, hora_inicio, hora_fim')
    .eq('user_id', userId)
    .eq('categoria', 'estudo')

  function duracaoHoras(horaInicio, horaFim) {
    const [hi, mi] = horaInicio.split(':').map(Number)
    const [hf, mf] = horaFim.split(':').map(Number)
    let minutos = hf * 60 + mf - (hi * 60 + mi)
    if (minutos <= 0) minutos += 24 * 60
    return minutos / 60
  }

  const horasPlanejadasPorDiaSemana = {}
  for (const b of blocosEstudo ?? []) {
    horasPlanejadasPorDiaSemana[b.dia_semana] =
      (horasPlanejadasPorDiaSemana[b.dia_semana] ?? 0) + duracaoHoras(b.hora_inicio, b.hora_fim)
  }
  const planejadoSemanalHoras = Object.values(horasPlanejadasPorDiaSemana).reduce((a, b) => a + b, 0)

  const ha4Semanas = new Date(Date.now() - 28 * MS_POR_DIA).toISOString()
  const { data: sessoes } = await supabaseAdmin
    .from('study_sessions')
    .select('duracao_liquida_segundos, iniciado_em, tecnica')
    .eq('user_id', userId)
    .not('finalizado_em', 'is', null)
    .gte('iniciado_em', ha4Semanas)

  function inicioSemana(dataIso) {
    const d = new Date(dataIso)
    d.setDate(d.getDate() - d.getDay())
    d.setHours(0, 0, 0, 0)
    return d.toISOString().slice(0, 10)
  }

  const realizadoPorSemana = {}
  const horasPorTecnica = {}
  for (const s of sessoes ?? []) {
    const semana = inicioSemana(s.iniciado_em)
    realizadoPorSemana[semana] = (realizadoPorSemana[semana] ?? 0) + s.duracao_liquida_segundos / 3600
    const tecnica = s.tecnica ?? 'nao_informada'
    horasPorTecnica[tecnica] = (horasPorTecnica[tecnica] ?? 0) + s.duracao_liquida_segundos / 3600
  }

  const semanas = Object.keys(realizadoPorSemana).sort()
  const comparativoPorSemana = semanas.map((semana) => ({
    semana,
    planejado: Number(planejadoSemanalHoras.toFixed(1)),
    realizado: Number(realizadoPorSemana[semana].toFixed(1)),
  }))

  const mediaRealizado =
    comparativoPorSemana.length > 0
      ? comparativoPorSemana.reduce((s, c) => s + c.realizado, 0) / comparativoPorSemana.length
      : 0

  const insights = []
  if (planejadoSemanalHoras > 0 && comparativoPorSemana.length > 0) {
    const percentualCumprido = Math.round((mediaRealizado / planejadoSemanalHoras) * 100)
    if (percentualCumprido >= 90) {
      insights.push(`Você está cumprindo ${percentualCumprido}% do que planeja no cronograma — ótima consistência.`)
    } else if (percentualCumprido >= 60) {
      insights.push(
        `Você está realizando ${percentualCumprido}% das horas planejadas no cronograma. Vale revisar se o plano está realista ou se algo está atrapalhando.`,
      )
    } else {
      insights.push(
        `Você está realizando só ${percentualCumprido}% das horas planejadas no cronograma — uma diferença grande entre o plano e a prática.`,
      )
    }
  }

  const tecnicaMaisUsada = Object.entries(horasPorTecnica).sort((a, b) => b[1] - a[1])[0]
  if (tecnicaMaisUsada) {
    const LABEL_TECNICA = { pomodoro: 'Pomodoro', livre: 'Livre', '52_17': '52/17', timeboxing: 'Timeboxing', outra: 'outra técnica' }
    insights.push(
      `Sua técnica mais usada é ${LABEL_TECNICA[tecnicaMaisUsada[0]] ?? tecnicaMaisUsada[0]}, com ${tecnicaMaisUsada[1].toFixed(1)}h registradas nas últimas 4 semanas.`,
    )
  }

  return {
    planejadoSemanalHoras: Number(planejadoSemanalHoras.toFixed(1)),
    comparativoPorSemana,
    horasPorTecnica: Object.entries(horasPorTecnica).map(([tecnica, horas]) => ({ tecnica, horas: Number(horas.toFixed(1)) })),
    insights,
  }
}
