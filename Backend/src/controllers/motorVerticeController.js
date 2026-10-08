import { supabaseAdmin } from '../config/supabaseClient.js'
import { calcularPriorizacao, calcularProjecaoConclusao, calcularVerticeScore } from '../services/motorVertice.js'

const MS_POR_DIA = 1000 * 60 * 60 * 24

// Busca o edital completo (matérias + itens) e enriquece cada item com dados de
// revisões atrasadas e dificuldade média das sessões — os dois fatores do Motor Vértice
// que não vivem direto em syllabus_items.
async function buscarEditalEnriquecido(userId, targetExamId) {
  const { data: syllabus } = await supabaseAdmin
    .from('syllabi')
    .select('id')
    .eq('user_id', userId)
    .eq('target_exam_id', targetExamId)
    .maybeSingle()

  if (!syllabus) return []

  const { data: materias } = await supabaseAdmin
    .from('syllabus_subjects')
    .select('*, syllabus_items(*)')
    .eq('syllabus_id', syllabus.id)
    .eq('user_id', userId)

  const itemIds = (materias ?? []).flatMap((m) => (m.syllabus_items ?? []).map((i) => i.id))
  if (itemIds.length === 0) return materias ?? []

  const hoje = new Date().toISOString().slice(0, 10)
  const { data: revisoesAtrasadas } = await supabaseAdmin
    .from('reviews')
    .select('syllabus_item_id')
    .eq('user_id', userId)
    .eq('concluida', false)
    .lt('agendada_para', hoje)
    .in('syllabus_item_id', itemIds)

  const { data: sessoes } = await supabaseAdmin
    .from('study_sessions')
    .select('syllabus_item_id, dificuldade_percebida')
    .eq('user_id', userId)
    .not('dificuldade_percebida', 'is', null)
    .in('syllabus_item_id', itemIds)

  const contagemAtrasadas = {}
  for (const r of revisoesAtrasadas ?? []) {
    contagemAtrasadas[r.syllabus_item_id] = (contagemAtrasadas[r.syllabus_item_id] ?? 0) + 1
  }

  const dificuldadesPorItem = {}
  for (const s of sessoes ?? []) {
    if (!dificuldadesPorItem[s.syllabus_item_id]) dificuldadesPorItem[s.syllabus_item_id] = []
    dificuldadesPorItem[s.syllabus_item_id].push(s.dificuldade_percebida)
  }

  return (materias ?? []).map((m) => ({
    ...m,
    syllabus_items: (m.syllabus_items ?? []).map((item) => ({
      ...item,
      revisoes_atrasadas: contagemAtrasadas[item.id] ?? 0,
      dificuldade_media: dificuldadesPorItem[item.id]
        ? dificuldadesPorItem[item.id].reduce((a, b) => a + b, 0) / dificuldadesPorItem[item.id].length
        : null,
    })),
  }))
}

// GET /motor-vertice/priorizacao?targetExamId=...&limite=5
// Devolve os N assuntos de maior prioridade agora, cada um com o score e os motivos —
// é o que alimenta o card "Próxima sessão" da tela Hoje e a lista completa se pedida.
export async function obterPriorizacao(req, res) {
  const { targetExamId, limite } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const { data: concurso } = await supabaseAdmin
    .from('target_exams')
    .select('data_prova')
    .eq('id', targetExamId)
    .eq('user_id', req.usuario.id)
    .maybeSingle()

  const materias = await buscarEditalEnriquecido(req.usuario.id, targetExamId)
  const priorizados = calcularPriorizacao(materias, concurso?.data_prova ?? null)

  const limiteNum = limite ? Number(limite) : priorizados.length
  res.json(priorizados.slice(0, limiteNum))
}

// GET /motor-vertice/projecao?targetExamId=...
// Reformulado pra ser profissional e calculista (ver comentário em motorVertice.js):
// mede cobertura em PONTOS (não itens brutos), vê a velocidade em média móvel de 4
// semanas, e compara com a data real da prova + o ritmo planejado do modelo de estudo.
export async function obterProjecao(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const materias = await buscarEditalEnriquecido(req.usuario.id, targetExamId)
  const todosItens = materias.flatMap((m) => m.syllabus_items ?? [])

  if (todosItens.length === 0) {
    return res.json({ editalVazio: true })
  }

  // Cobertura em pontos: cada item vale até 3 (teoria/questões/revisão) — igual ao
  // cálculo de metricasEdital.js, pra bater com o que a aba Edital já mostra.
  const pontosTotais = todosItens.length * 3
  const pontosFeitos = todosItens.reduce(
    (soma, i) => soma + (i.teoria_feita ? 1 : 0) + (i.questoes_feitas ? 1 : 0) + (i.revisao_feita ? 1 : 0),
    0,
  )

  // Velocidade: em vez de contar só o estado atual (que não diz QUANDO cada caixa foi
  // marcada dentro da janela), soma quantas caixas novas foram marcadas em cada uma das
  // últimas 4 semanas, usando study_sessions como proxy de "toque" no item (a mesma
  // lógica que zera o fator tempoSemRevisar do Motor Vértice) — mais fiel à trajetória
  // real do que um snapshot único de 30 dias.
  const itemIds = todosItens.map((i) => i.id)
  const ha28Dias = new Date(Date.now() - 28 * MS_POR_DIA)
  const { data: sessoesRecentes } = await supabaseAdmin
    .from('study_sessions')
    .select('syllabus_item_id, iniciado_em, questoes_feitas')
    .eq('user_id', req.usuario.id)
    .not('finalizado_em', 'is', null)
    .gte('iniciado_em', ha28Dias.toISOString())
    .in('syllabus_item_id', itemIds.length > 0 ? itemIds : ['00000000-0000-0000-0000-000000000000'])

  // Aproximação: cada sessão de estudo finalizada num item conta como 1 ponto de
  // progresso naquela semana (teoria tocada), e se registrou questões, mais 1 ponto
  // (questões praticadas) — não é uma contagem exata de qual caixa foi marcada
  // (o sistema não grava esse evento), mas é um proxy muito mais fiel à atividade real
  // semana a semana do que "itens 100% consolidados", que é um evento raro e tardio.
  const pontosGanhosUltimas4Semanas = [0, 0, 0, 0]
  for (const s of sessoesRecentes ?? []) {
    const diasAtras = Math.floor((Date.now() - new Date(s.iniciado_em).getTime()) / MS_POR_DIA)
    const semanaIndex = Math.min(3, Math.floor(diasAtras / 7)) // 0 = semana mais recente
    const pontos = 1 + (s.questoes_feitas > 0 ? 1 : 0)
    pontosGanhosUltimas4Semanas[3 - semanaIndex] += pontos // inverte: [mais antiga...mais recente]
  }

  const { data: concurso } = await supabaseAdmin
    .from('target_exams')
    .select('data_prova')
    .eq('id', targetExamId)
    .eq('user_id', req.usuario.id)
    .maybeSingle()

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('horas_semanais_disponiveis')
    .eq('id', req.usuario.id)
    .single()

  const ha7Dias = new Date(Date.now() - 7 * MS_POR_DIA).toISOString()
  const { data: sessoesUltimaSemana } = await supabaseAdmin
    .from('study_sessions')
    .select('duracao_liquida_segundos')
    .eq('user_id', req.usuario.id)
    .not('finalizado_em', 'is', null)
    .gte('iniciado_em', ha7Dias)

  const horasEstudadasUltimaSemana = (sessoesUltimaSemana ?? []).reduce((s, x) => s + x.duracao_liquida_segundos, 0) / 3600

  // Horas que o Cronograma CONCRETO (não a meta abstrata do perfil) de fato tem
  // alocadas como "estudo" por semana — usado pra responder "dado o plano que eu
  // montei, quando eu termino o edital", não só "no ritmo que venho fazendo".
  const { data: blocosEstudo } = await supabaseAdmin
    .from('availability_blocks')
    .select('id')
    .eq('user_id', req.usuario.id)
    .eq('categoria', 'estudo')

  const horasSemanaisNoCronograma = (blocosEstudo ?? []).length

  // Produtividade histórica real: pontos de edital ganhos nas últimas 4 semanas por
  // hora efetivamente estudada no mesmo período — converte "horas planejadas" em
  // "pontos esperados" usando o próprio histórico do aluno, não um chute genérico.
  const ha28Dias2 = new Date(Date.now() - 28 * MS_POR_DIA).toISOString()
  const { data: sessoesUltimas4Semanas } = await supabaseAdmin
    .from('study_sessions')
    .select('duracao_liquida_segundos')
    .eq('user_id', req.usuario.id)
    .not('finalizado_em', 'is', null)
    .gte('iniciado_em', ha28Dias2)

  const horasUltimas4Semanas = (sessoesUltimas4Semanas ?? []).reduce((s, x) => s + x.duracao_liquida_segundos, 0) / 3600
  const pontosGanhosTotal4Semanas = pontosGanhosUltimas4Semanas.reduce((a, b) => a + b, 0)
  const pontosPorHoraEstudada = horasUltimas4Semanas > 0 ? pontosGanhosTotal4Semanas / horasUltimas4Semanas : null

  const projecao = calcularProjecaoConclusao({
    pontosFeitos,
    pontosTotais,
    pontosGanhosUltimas4Semanas,
    dataProva: concurso?.data_prova ?? null,
    horasSemanaisPlanejadas: profile?.horas_semanais_disponiveis ?? null,
    horasEstudadasUltimaSemana,
    horasSemanaisNoCronograma,
    pontosPorHoraEstudada,
  })
  res.json(projecao)
}

// GET /motor-vertice/score?targetExamId=...
export async function obterVerticeScore(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const materias = await buscarEditalEnriquecido(req.usuario.id, targetExamId)
  const todosItens = materias.flatMap((m) => m.syllabus_items ?? [])

  const coberturaPercentual =
    todosItens.length > 0
      ? Math.round(
          (todosItens.reduce((s, i) => s + (i.teoria_feita ? 1 : 0) + (i.questoes_feitas ? 1 : 0) + (i.revisao_feita ? 1 : 0), 0) /
            (todosItens.length * 3)) *
            100,
        )
      : 0

  const dominioMedioPercentual =
    todosItens.length > 0 ? todosItens.reduce((s, i) => s + (i.dominio_estimado ?? 0), 0) / todosItens.length : 0

  const ha30Dias = new Date(Date.now() - 30 * MS_POR_DIA).toISOString()
  const { data: sessoesRecentes } = await supabaseAdmin
    .from('study_sessions')
    .select('iniciado_em')
    .eq('user_id', req.usuario.id)
    .gte('iniciado_em', ha30Dias)

  const diasComSessaoUltimos30 = new Set((sessoesRecentes ?? []).map((s) => s.iniciado_em.slice(0, 10))).size

  const { data: simulados } = await supabaseAdmin
    .from('mock_exams')
    .select('mock_results(nota)')
    .eq('user_id', req.usuario.id)
    .eq('target_exam_id', targetExamId)

  const notas = (simulados ?? []).flatMap((s) => s.mock_results?.map((r) => r.nota) ?? [])
  const mediaSimulados = notas.length > 0 ? notas.reduce((a, b) => a + b, 0) / notas.length : 0

  const resultado = calcularVerticeScore({ coberturaPercentual, dominioMedioPercentual, diasComSessaoUltimos30, mediaSimulados })
  res.json(resultado)
}
