// Modelos de Estudo (pedido do usuário): 4 perfis de ritmo — Manual (sem automação),
// Iniciante/Intermediário/Avançado (parametrizados por carga horária semanal).
//
// Os números de cada nível são calibrados pela ciência da aprendizagem, não
// inventados:
//   - Intervalo de revisão espaçada: curva de esquecimento de Ebbinghaus (1885) +
//     spacing effect de Cepeda et al. (2008, Psychological Science) — quanto menos
//     tempo disponível, mais curtos e frequentes os intervalos iniciais precisam ser
//     (modelo Leitner simplificado); quanto mais tempo, mais a progressão se aproxima
//     do SM-2 completo (base do Anki), que espaça mais pois revisa com mais frequência
//     absoluta mesmo assim.
//   - Cadência de simulados: testing effect (Roediger & Karpicke, 2006) e a
//     classificação de "alta utilidade" de practice testing em Dunlosky et al. (2013,
//     Psychological Science in the Public Interest).
//   - Proporção teoria/prática: decorre do mesmo testing effect — prática ativa
//     consolida mais que releitura passiva, por isso a proporção pende pra questões
//     conforme a carga horária (e portanto o volume de teoria já coberta) cresce.
//   - Interleaving (alternância de matérias): Rohrer & Taylor (2007/2010) e Rohrer,
//     Dedrick & Stershic (2014) — prática intercalada supera prática em blocos.
//   - Bloco de foco/pausa: Pomodoro clássico (25/5) não tem base fisiológica rígida,
//     mas atenção sustentada de pico cai após ~20-30min; ciclos ultradianos sustentam
//     blocos de 90-120min pra quem tem mais reserva de energia (dedicação maior).
export const MODELOS_ESTUDO = {
  manual: {
    label: 'Manual',
    descricao: 'Você ajusta sua própria rotina de estudos — sem geração automática de agenda nem metas fixas.',
    faixaHoras: null,
    automatico: false,
  },
  iniciante: {
    label: 'Iniciante',
    descricao: 'Até 15h semanais — ideal para quem concilia o estudo com trabalho integral ou outras obrigações.',
    faixaHoras: { min: 1, max: 15 },
    automatico: true,
    intervalosRevisaoDias: [1, 3, 7, 14],
    simuladosPorSemana: 0.5, // 1 a cada 2 semanas
    questoesPorDiaSugerido: 15,
    proporcaoTeoria: 0.6,
    proporcaoPratica: 0.4,
    materiasPorSessao: 2, // interleaving: no máximo 2 matérias diferentes por sessão
    tecnicaRecomendada: { tecnica: 'pomodoro', focoMinutos: 25, pausaMinutos: 5 },
  },
  intermediario: {
    label: 'Intermediário',
    descricao: 'Entre 15h e 40h semanais — ritmo consistente para quem tem boa parte do dia livre para estudar.',
    faixaHoras: { min: 15, max: 40 },
    automatico: true,
    intervalosRevisaoDias: [1, 4, 10, 21],
    simuladosPorSemana: 1,
    questoesPorDiaSugerido: 45,
    proporcaoTeoria: 0.5,
    proporcaoPratica: 0.5,
    materiasPorSessao: 3,
    tecnicaRecomendada: { tecnica: '52_17' },
  },
  avancado: {
    label: 'Avançado',
    descricao: '40h ou mais semanais — ritmo de dedicação exclusiva, com alta intensidade de prática.',
    faixaHoras: { min: 40, max: null },
    automatico: true,
    intervalosRevisaoDias: [1, 3, 7, 15, 30],
    simuladosPorSemana: 1.5,
    questoesPorDiaSugerido: 90,
    proporcaoTeoria: 0.3,
    proporcaoPratica: 0.7,
    materiasPorSessao: 4,
    tecnicaRecomendada: { tecnica: 'ciclo_90min' },
  },
}

export function obterConfiguracaoModelo(modeloEstudo) {
  return MODELOS_ESTUDO[modeloEstudo] ?? MODELOS_ESTUDO.manual
}

// Produtividade de referência: pontos de cobertura (teoria/questões/revisão por item)
// ganhos por hora de estudo. ~1 ponto/hora é conservador — serve de base quando o aluno
// ainda não tem histórico real (mesmo número usado na projeção do Motor Vértice).
export const PONTOS_POR_HORA_REFERENCIA = 1

// Qual modelo cobre uma dada carga horária semanal (pra recomendar o nível certo).
export function modeloParaHorasSemana(horasSemana) {
  if (horasSemana >= 40) return 'avancado'
  if (horasSemana >= 15) return 'intermediario'
  return 'iniciante'
}

// Análise de viabilidade: dado o tamanho do edital (pontos restantes de cobertura), as
// horas/semana que o aluno pretende e o prazo que ele deseja para fechar o edital,
// responde se dá tempo — e, se não der, QUANTAS horas/semana seriam necessárias e qual
// MODELO isso representa. É o aviso que o usuário pediu: "se ele escolher Iniciante e
// disser que quer fechar em 4 meses, avise se é possível e qual plano seria melhor".
//
// Tudo em pontos de cobertura (cada item do edital vale 3: teoria/questões/revisão),
// convertendo horas→pontos pela produtividade de referência.
export function analisarViabilidade({ pontosRestantes, horasSemana, prazoMeses, modeloEscolhido, pontosPorHora = PONTOS_POR_HORA_REFERENCIA }) {
  if (!pontosRestantes || pontosRestantes <= 0) return { semEdital: true }
  if (!horasSemana || horasSemana <= 0 || !prazoMeses || prazoMeses <= 0) return { dadosInsuficientes: true }

  const semanasDisponiveis = (prazoMeses * 30.44) / 7 // média de semanas por mês
  const pontosPorSemanaPlanejado = horasSemana * pontosPorHora
  const semanasNecessarias = pontosRestantes / pontosPorSemanaPlanejado
  const viavel = semanasNecessarias <= semanasDisponiveis

  // Horas/semana que fechariam o edital EXATAMENTE no prazo desejado.
  const horasSemanaNecessarias = Math.ceil((pontosRestantes / pontosPorHora / semanasDisponiveis) * 10) / 10
  const modeloRecomendado = modeloParaHorasSemana(horasSemanaNecessarias)
  const horasPorDiaNecessarias = Math.round((horasSemanaNecessarias / 7) * 10) / 10

  return {
    viavel,
    prazoMeses,
    horasSemana,
    modeloEscolhido,
    semanasNecessarias: Math.ceil(semanasNecessarias),
    semanasDisponiveis: Math.floor(semanasDisponiveis),
    // Quando NÃO dá tempo:
    horasSemanaNecessarias,
    horasPorDiaNecessarias,
    modeloRecomendado,
    modeloRecomendadoLabel: MODELOS_ESTUDO[modeloRecomendado]?.label ?? modeloRecomendado,
    // Quando o modelo escolhido não comporta as horas que o aluno quer fazer.
    modeloCorretoParaHoras: modeloParaHorasSemana(horasSemana),
  }
}

// Intervalo padrão (em dias) pra PRIMEIRO agendamento de revisão de um assunto recém
// estudado, conforme o modelo do usuário — concluirRevisao() já é adaptativo pelo
// desempenho a partir daí (seção 8.8), isso só define o ponto de partida.
export function primeiroIntervaloRevisao(modeloEstudo) {
  const config = obterConfiguracaoModelo(modeloEstudo)
  return config.intervalosRevisaoDias?.[0] ?? 3
}
