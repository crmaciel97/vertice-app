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

// Projeção de conclusão do edital (seção 8.5): usa a velocidade histórica (itens
// consolidados por semana, medida pelas últimas sessões) para estimar quando o
// conteúdo restante termina. Sem dado suficiente, devolve null (o Frontend mostra
// "ainda sem dados" em vez de forçar uma data).
export function calcularProjecaoConclusao({ itensRestantes, itensConsolidadosUltimos30Dias }) {
  if (itensRestantes <= 0) return { concluido: true }
  if (itensConsolidadosUltimos30Dias <= 0) return { semDadosSuficientes: true }

  const velocidadeSemanal = itensConsolidadosUltimos30Dias / (30 / 7)
  const semanasRestantes = itensRestantes / velocidadeSemanal

  const diasEstimados = Math.round(semanasRestantes * 7)
  // intervalo de confiança simples: ±20% para nunca prometer falsa precisão (seção 8.5)
  const diasMin = Math.round(diasEstimados * 0.85)
  const diasMax = Math.round(diasEstimados * 1.2)

  const hoje = new Date()
  const dataMin = new Date(hoje.getTime() + diasMin * MS_POR_DIA)
  const dataMax = new Date(hoje.getTime() + diasMax * MS_POR_DIA)

  return { dataMin: dataMin.toISOString().slice(0, 10), dataMax: dataMax.toISOString().slice(0, 10) }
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
