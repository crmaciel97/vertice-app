import { supabaseAdmin } from '../config/supabaseClient.js'

const FRASES_MOTIVACIONAIS = [
  'Toda hora estudada é um passo a mais rumo à aprovação.',
  'Consistência vence intensidade. Continue.',
  'Você está construindo o futuro que quer, uma sessão de cada vez.',
  'Quem estuda todos os dias não sente o peso do dia da prova.',
  'Seu eu do futuro agradece o esforço de hoje.',
  'Disciplina é a ponte entre onde você está e onde quer chegar.',
]

function fraseDoDia() {
  const diaDoAno = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000)
  return FRASES_MOTIVACIONAIS[diaDoAno % FRASES_MOTIVACIONAIS.length]
}

// Banco de horas total (item 8): soma de todas as sessões finalizadas, com destaque
// para o Dashboard e uma frase motivacional que roda por dia.
export async function calcularBancoDeHoras(userId) {
  const { data: sessoes } = await supabaseAdmin
    .from('study_sessions')
    .select('duracao_liquida_segundos, iniciado_em')
    .eq('user_id', userId)
    .not('finalizado_em', 'is', null)

  const totalSegundos = (sessoes ?? []).reduce((s, x) => s + x.duracao_liquida_segundos, 0)

  const hoje = new Date().toISOString().slice(0, 10)
  const segundosHoje = (sessoes ?? [])
    .filter((s) => s.iniciado_em.slice(0, 10) === hoje)
    .reduce((s, x) => s + x.duracao_liquida_segundos, 0)

  const inicioSemana = new Date()
  inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay())
  inicioSemana.setHours(0, 0, 0, 0)
  const segundosSemana = (sessoes ?? [])
    .filter((s) => new Date(s.iniciado_em) >= inicioSemana)
    .reduce((s, x) => s + x.duracao_liquida_segundos, 0)

  return {
    totalHoras: Number((totalSegundos / 3600).toFixed(1)),
    horasHoje: Number((segundosHoje / 3600).toFixed(1)),
    horasSemana: Number((segundosSemana / 3600).toFixed(1)),
    totalSessoes: (sessoes ?? []).length,
    frase: fraseDoDia(),
  }
}
