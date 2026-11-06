// Motor Vértice — algoritmo de priorização (seção 8.6 do documento mestre).
//
// Para cada assunto (syllabus_item) não consolidado, calcula um score de 0 a 100
// combinando os fatores que o documento mestre lista. Cada fator é normalizado para
// 0-1 e multiplicado por um peso, para o resultado final ser comparável entre assuntos
// de qualquer concurso. NUNCA é caixa-preta: toda função de fator devolve também o
// "motivo" em linguagem simples, usado no card "Por que estudar isso agora?".
//
// Fatores e pesos (somam 1.0):
//   - pesoEdital           0.20  → assuntos de maior incidência na banca pesam mais (Pareto)
//   - tempoSemRevisar      0.15  → quanto mais tempo sem tocar no assunto, maior a urgência
//   - proximidadeProva     0.15  → quanto mais perto da prova, mais a agenda se concentra
//   - desempenho           0.15  → domínio estimado baixo = prioridade mais alta
//   - dificuldade          0.10  → assuntos que o usuário marcou como difíceis sobem
//   - revisoesAtrasadas    0.10  → cada revisão atrasada empurra o assunto pra cima
//   - classificacaoSimulados 0.15 → assuntos "fraco" em simulados ganham peso extra,
//     "forte" perdem peso — é o mecanismo que liga o Motor Vértice à análise de
//     desempenho em simulados (services/analiseDesempenho.js).

const PESOS = {
  pesoEdital: 0.2,
  tempoSemRevisar: 0.15,
  proximidadeProva: 0.15,
  desempenho: 0.15,
  dificuldade: 0.1,
  revisoesAtrasadas: 0.1,
  classificacaoSimulados: 0.15,
}

const MS_POR_DIA = 1000 * 60 * 60 * 24

function clamp01(valor) {
  return Math.max(0, Math.min(1, valor))
}

// Normaliza o peso_edital (escala livre definida pelo usuário, ex: nº de incidências
// em prova) relativo ao maior peso already cadastrado no mesmo edital.
function fatorPesoEdital(item, materia, maiorPeso) {
  const peso = materia.peso_edital ?? 1
  const valor = maiorPeso > 0 ? clamp01(peso / maiorPeso) : 0.5
  return { valor, motivo: `Peso ${peso} no edital (matéria "${materia.nome}")` }
}

function fatorTempoSemRevisar(item, agora) {
  const referencia = item.atualizado_em ? new Date(item.atualizado_em) : new Date(item.criado_em)
  const diasSemMexer = Math.max(0, (agora - referencia) / MS_POR_DIA)
  // satura em 30 dias: 30+ dias sem tocar = fator máximo
  const valor = clamp01(diasSemMexer / 30)
  const dias = Math.round(diasSemMexer)
  return { valor, motivo: dias === 0 ? 'Você mexeu nisso hoje' : `${dias} dia(s) sem revisar este assunto` }
}

function fatorProximidadeProva(dataProva, agora) {
  if (!dataProva) return { valor: 0.4, motivo: 'Data da prova ainda não definida' }
  const diasAteProva = (new Date(`${dataProva}T00:00:00`) - agora) / MS_POR_DIA
  if (diasAteProva <= 0) return { valor: 1, motivo: 'A prova já chegou ou passou' }
  // quanto menor o prazo, maior o fator — satura em 180 dias
  const valor = clamp01(1 - diasAteProva / 180)
  return { valor, motivo: `Faltam ${Math.ceil(diasAteProva)} dias para a prova` }
}

function fatorDesempenho(item) {
  const dominio = item.dominio_estimado ?? 0
  const valor = clamp01(1 - dominio / 100)
  return { valor, motivo: `Domínio estimado de ${Math.round(dominio)}%` }
}

function fatorDificuldade(item) {
  // dificuldade_percebida vem das sessões de estudo (1-5); sem dado ainda, fica neutro
  const dificuldade = item.dificuldade_media ?? 3
  const valor = clamp01((dificuldade - 1) / 4)
  return { valor, motivo: item.dificuldade_media ? `Dificuldade percebida ${dificuldade.toFixed(1)}/5` : 'Sem sessões registradas ainda' }
}

function fatorRevisoesAtrasadas(item, agora) {
  const atrasadas = item.revisoes_atrasadas ?? 0
  const valor = clamp01(atrasadas / 3) // 3+ revisões atrasadas = fator máximo
  return {
    valor,
    motivo: atrasadas === 0 ? 'Nenhuma revisão atrasada' : `${atrasadas} revisão(ões) atrasada(s)`,
  }
}

// Classificação vinda da análise de desempenho em simulados (services/analiseDesempenho.js).
// "fraco" empurra o assunto para cima, "forte" libera espaço para o resto do edital.
function fatorClassificacaoSimulados(item) {
  const mapa = { fraco: 1, atencao: 0.5, forte: 0.1 }
  if (!item.classificacao_desempenho) return { valor: 0.5, motivo: 'Sem simulados suficientes para classificar' }

  const valor = mapa[item.classificacao_desempenho]
  const motivo = {
    fraco: 'Classificado como ponto fraco nos últimos simulados',
    atencao: 'Desempenho em simulados pede atenção',
    forte: 'Você está indo bem nesse assunto nos simulados',
  }[item.classificacao_desempenho]

  return { valor, motivo }
}

/**
 * Calcula o score de cada item não consolidado de um edital.
 * @param {Array} materias - matérias com syllabus_items (já enriquecidos com revisoes_atrasadas e dificuldade_media)
 * @param {string|null} dataProva
 * @returns {Array} itens ordenados por score desc, cada um com { item, materia, score, motivos }
 */
export function calcularPriorizacao(materias, dataProva) {
  const agora = new Date()
  const maiorPeso = Math.max(1, ...materias.map((m) => m.peso_edital ?? 1))

  const candidatos = materias.flatMap((materia) =>
    (materia.syllabus_items ?? [])
      .filter((item) => !(item.teoria_feita && item.questoes_feitas && item.revisao_feita))
      .map((item) => {
        const fatores = {
          pesoEdital: fatorPesoEdital(item, materia, maiorPeso),
          tempoSemRevisar: fatorTempoSemRevisar(item, agora),
          proximidadeProva: fatorProximidadeProva(dataProva, agora),
          desempenho: fatorDesempenho(item),
          dificuldade: fatorDificuldade(item),
          revisoesAtrasadas: fatorRevisoesAtrasadas(item, agora),
          classificacaoSimulados: fatorClassificacaoSimulados(item),
        }

        const score = Object.entries(fatores).reduce((soma, [chave, { valor }]) => soma + valor * PESOS[chave], 0) * 100

        // ordena os motivos pelo peso*valor (contribuição real ao score), pega os 2 principais
        const motivosPrincipais = Object.entries(fatores)
          .sort((a, b) => b[1].valor * PESOS[b[0]] - a[1].valor * PESOS[a[0]])
          .slice(0, 2)
          .map(([, f]) => f.motivo)

        return { item, materia, score: Math.round(score), motivos: motivosPrincipais }
      }),
  )

  return candidatos.sort((a, b) => b.score - a.score)
}

// Projeção de conclusão do edital (seção 8.5) — reformulada pra ser profissional e
// calculista de verdade: a versão antiga só contava ITENS consolidados (ignorando que
// "Direito Constitucional inteiro" e "um artigo de lei seca" são itens do mesmo peso),
// nunca olhava a data da prova, e sua banda de confiança fixa (±15%/±20%) sobre uma
// amostra pequena de 30 dias gerava intervalos de meses de diferença.
//
// Nova fórmula:
//   1. Mede COBERTURA (% de pontos feitos, igual ao card do Edital — cada item vale até
//      3 pontos: teoria/questões/revisão), não contagem bruta de itens. Pontos
//      parciais contam, então progresso real aparece mais cedo.
//   2. Velocidade = pontos de cobertura ganhos por semana, em MÉDIA MÓVEL das últimas
//      4 semanas (não só "últimos 30 dias" como um bloco único) — suaviza ruído de
//      semanas atípicas (ex: uma semana de prova de outro concurso).
//   3. Compara a data projetada de conclusão DIRETAMENTE com target_exams.data_prova
//      (quando existe) — o dado mais importante pro aluno: "vai dar tempo ou não".
//   4. Também projeta a MELHOR velocidade possível (capacidade do modelo de estudo /
//      horas_semanais_disponiveis) pra mostrar se o problema é ritmo real abaixo do
//      planejado, não só "vai terminar tarde".
export function calcularProjecaoConclusao({
  pontosFeitos,
  pontosTotais,
  pontosGanhosUltimas4Semanas, // array de 4 números, semana mais antiga primeiro
  dataProva,
  horasSemanaisPlanejadas,
  horasEstudadasUltimaSemana,
  horasSemanaisNoCronograma, // soma real de blocos "estudo" no Cronograma (availability_blocks)
  pontosPorHoraEstudada, // produtividade histórica: pontos de edital ganhos por hora efetivamente estudada
}) {
  if (pontosTotais <= 0) return { editalVazio: true }

  // Produtividade usada na projeção pelo cronograma. Quando o aluno AINDA não tem
  // histórico de estudo (pontosPorHoraEstudada null — usuário novo que só montou a
  // agenda), usamos uma produtividade de referência conservadora (PONTOS_POR_HORA_PADRAO)
  // em vez de desistir da projeção. Era esse o bug: a projeção prometia funcionar "mesmo
  // antes de ter semanas de histórico", mas sem histórico ela caía em "sem dados" e nunca
  // aparecia, mesmo com o Cronograma cheio de blocos de estudo.
  const PONTOS_POR_HORA_PADRAO = 1 // ~1 ponto de cobertura (teoria/questões/revisão) por hora
  const produtividadeParaCronograma = pontosPorHoraEstudada && pontosPorHoraEstudada > 0 ? pontosPorHoraEstudada : PONTOS_POR_HORA_PADRAO
  const produtividadeEhEstimada = !(pontosPorHoraEstudada && pontosPorHoraEstudada > 0)

  const pontosRestantes = Math.max(0, pontosTotais - pontosFeitos)
  const coberturaAtual = Math.round((pontosFeitos / pontosTotais) * 100)

  if (pontosRestantes === 0) return { concluido: true, coberturaAtual: 100 }

  // Projeção baseada no PLANO (cronograma montado), calculada sempre que der — serve
  // tanto como complemento quando há velocidade real, quanto como projeção PRINCIPAL
  // quando o aluno ainda não tem histórico de velocidade (pedido do usuário: a projeção
  // deve funcionar independentemente do quanto ele já estudou, exceto edital vazio).
  const projecaoCronograma = calcularProjecaoPeloCronograma({
    pontosRestantes,
    horasSemanaisNoCronograma,
    pontosPorHoraEstudada: produtividadeParaCronograma,
    produtividadeEhEstimada,
    dataProva,
  })

  const semanasComDado = (pontosGanhosUltimas4Semanas ?? []).filter((p) => p > 0).length
  const velocidadeSemanal =
    (pontosGanhosUltimas4Semanas ?? []).reduce((a, b) => a + b, 0) / ((pontosGanhosUltimas4Semanas ?? []).length || 1)

  // Sem velocidade realizada (aluno novo, ou parou nas últimas 4 semanas): em vez de
  // desistir, projeta pelo cronograma montado, se houver. Só cai no "sem dados" quando
  // também não há plano de horas — aí realmente não há base nenhuma pra estimar.
  if (semanasComDado === 0 || velocidadeSemanal <= 0) {
    if (projecaoCronograma && !projecaoCronograma.semHorasAlocadas) {
      return {
        coberturaAtual,
        pontosRestantes,
        baseProjecao: 'cronograma', // sinaliza ao front que a projeção principal vem do plano
        dataMin: projecaoCronograma.dataEstimada,
        dataMax: projecaoCronograma.dataEstimada,
        dataEstimadaCentral: projecaoCronograma.dataEstimada,
        diasAteProva: projecaoCronograma.diasAteProva,
        folgaDias: projecaoCronograma.folgaDias,
        statusPrazo: projecaoCronograma.statusPrazo,
        velocidadeParada: velocidadeSemanal <= 0 && semanasComDado > 0,
        semHistoricoRealizado: true,
        projecaoPeloCronograma: projecaoCronograma,
      }
    }
    // Nem histórico, nem cronograma: sem base pra projetar. Orienta o próximo passo.
    return {
      semDadosSuficientes: true,
      coberturaAtual,
      pontosRestantes,
      velocidadeParada: velocidadeSemanal <= 0 && semanasComDado > 0,
      semCronograma: true,
    }
  }

  const semanasRestantes = pontosRestantes / velocidadeSemanal
  const diasEstimados = Math.round(semanasRestantes * 7)

  // Banda de confiança agora é função da QUANTIDADE de semanas com dado real: com só 1
  // semana de histórico a incerteza é maior (±35%); com as 4 completas, mais estreita
  // (±15%) — nunca finge mais precisão do que o dado suporta, mas também não explode
  // pra 6 meses de diferença só por causa de um denominador pequeno.
  const margemPorSemanasDeDado = { 1: 0.35, 2: 0.28, 3: 0.2, 4: 0.15 }
  const margem = margemPorSemanasDeDado[semanasComDado] ?? 0.35

  const diasMin = Math.max(1, Math.round(diasEstimados * (1 - margem)))
  const diasMax = Math.round(diasEstimados * (1 + margem))

  const hoje = new Date()
  const dataMin = new Date(hoje.getTime() + diasMin * MS_POR_DIA)
  const dataMax = new Date(hoje.getTime() + diasMax * MS_POR_DIA)
  const dataEstimadaCentral = new Date(hoje.getTime() + diasEstimados * MS_POR_DIA)

  const resultado = {
    coberturaAtual,
    pontosRestantes,
    dataMin: dataMin.toISOString().slice(0, 10),
    dataMax: dataMax.toISOString().slice(0, 10),
    dataEstimadaCentral: dataEstimadaCentral.toISOString().slice(0, 10),
    semanasComDado,
  }

  // Comparação direta com a prova: o dado mais importante. "vai dar tempo?" em vez de
  // só "quando termina" solto no ar.
  if (dataProva) {
    const diasAteProva = Math.round((new Date(`${dataProva}T00:00:00`) - hoje) / MS_POR_DIA)
    const folgaDias = diasAteProva - diasEstimados

    resultado.diasAteProva = diasAteProva
    resultado.folgaDias = folgaDias

    if (diasAteProva <= 0) {
      resultado.statusPrazo = 'prova_chegou'
    } else if (folgaDias >= 14) {
      resultado.statusPrazo = 'confortavel'
    } else if (folgaDias >= 0) {
      resultado.statusPrazo = 'apertado'
    } else {
      resultado.statusPrazo = 'nao_vai_dar_tempo'
      // quanto de velocidade extra (pontos/semana) seria preciso pra chegar a tempo
      const semanasAteProva = diasAteProva / 7
      resultado.velocidadeNecessariaPorSemana = semanasAteProva > 0 ? Math.ceil(pontosRestantes / semanasAteProva) : null
    }
  }

  // Ritmo real vs. planejado: se o modelo de estudo promete N horas/semana mas o aluno
  // estudou menos que isso na última semana, aponta isso como causa provável do atraso.
  if (horasSemanaisPlanejadas && horasEstudadasUltimaSemana !== undefined) {
    resultado.horasSemanaisPlanejadas = horasSemanaisPlanejadas
    resultado.horasEstudadasUltimaSemana = Math.round(horasEstudadasUltimaSemana * 10) / 10
    resultado.ritmoAbaixoDoPlanejado = horasEstudadasUltimaSemana < horasSemanaisPlanejadas * 0.8
  }

  // Projeção "se eu seguir o cronograma que montei": diferente da projeção acima (que
  // usa a velocidade JÁ REALIZADA), esta usa as horas que o Cronograma concreto
  // (availability_blocks com categoria='estudo') de fato tem alocadas por semana,
  // convertidas em pontos/semana pela produtividade histórica do próprio aluno
  // (pontosPorHoraEstudada). Responde exatamente "dado meu plano de estudo montado,
  // quando eu termino o edital" — em vez de só "no ritmo atual".
  if (projecaoCronograma) {
    resultado.projecaoPeloCronograma = projecaoCronograma
  }

  return resultado
}

// Projeção pela agenda montada no Cronograma (availability_blocks categoria='estudo'),
// convertendo horas/semana planejadas em pontos/semana pela produtividade histórica do
// aluno. Isolada em função própria para servir também como projeção principal quando
// não há velocidade realizada. Retorna null quando não há como estimar (sem horas e
// sem produtividade conhecida) ou { semHorasAlocadas:true } quando o cronograma existe
// mas está sem blocos de estudo.
function calcularProjecaoPeloCronograma({ pontosRestantes, horasSemanaisNoCronograma, pontosPorHoraEstudada, produtividadeEhEstimada, dataProva }) {
  if (horasSemanaisNoCronograma === 0) return { semHorasAlocadas: true }
  if (horasSemanaisNoCronograma === undefined || !pontosPorHoraEstudada || pontosPorHoraEstudada <= 0) return null

  const velocidadeSemanalPlanejada = horasSemanaisNoCronograma * pontosPorHoraEstudada
  if (velocidadeSemanalPlanejada <= 0) return { semHorasAlocadas: true }

  const hoje = new Date()
  const semanasRestantesPlanejado = pontosRestantes / velocidadeSemanalPlanejada
  const diasEstimadosPlanejado = Math.round(semanasRestantesPlanejado * 7)
  const dataEstimadaPlanejado = new Date(hoje.getTime() + diasEstimadosPlanejado * MS_POR_DIA)

  const projecao = {
    horasSemanaisNoCronograma: Math.round(horasSemanaisNoCronograma * 10) / 10,
    dataEstimada: dataEstimadaPlanejado.toISOString().slice(0, 10),
    diasEstimados: diasEstimadosPlanejado,
    produtividadeEhEstimada: !!produtividadeEhEstimada,
  }

  if (dataProva) {
    const diasAteProva = Math.round((new Date(`${dataProva}T00:00:00`) - hoje) / MS_POR_DIA)
    const folgaDiasPlanejado = diasAteProva - diasEstimadosPlanejado
    projecao.diasAteProva = diasAteProva
    projecao.folgaDias = folgaDiasPlanejado
    projecao.vaiDarTempo = folgaDiasPlanejado >= 0
    if (diasAteProva <= 0) projecao.statusPrazo = 'prova_chegou'
    else if (folgaDiasPlanejado >= 14) projecao.statusPrazo = 'confortavel'
    else if (folgaDiasPlanejado >= 0) projecao.statusPrazo = 'apertado'
    else projecao.statusPrazo = 'nao_vai_dar_tempo'
  }

  return projecao
}

// Vértice Score (seção 8.12): índice interno de organização do estudo (0-100), NUNCA
// chamado de "chance de aprovação". Combina cobertura, domínio médio, consistência
// (dias com sessão nos últimos 30) e desempenho em simulados.
export function calcularVerticeScore({ coberturaPercentual, dominioMedioPercentual, diasComSessaoUltimos30, mediaSimulados }) {
  const consistencia = clamp01(diasComSessaoUltimos30 / 20) * 100 // 20+ dias ativos em 30 = máximo

  const componentes = {
    cobertura: coberturaPercentual ?? 0,
    dominio: dominioMedioPercentual ?? 0,
    consistencia,
    simulados: mediaSimulados ?? 0,
  }

  const pesos = { cobertura: 0.3, dominio: 0.3, consistencia: 0.2, simulados: 0.2 }
  const score = Object.entries(componentes).reduce((soma, [chave, valor]) => soma + valor * pesos[chave], 0)

  return { score: Math.round(score), componentes }
}
