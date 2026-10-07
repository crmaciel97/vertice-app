// Calcula o progresso do edital a partir do checklist manual (Teoria/Questões/Revisão),
// exatamente como a barra "PROGRESSO" da planilha de referência: cada item vale 3 pontos
// possíveis (uma por coluna marcada), somamos tudo e dividimos pelo total possível.
// Isso é cálculo puro sobre dados que o usuário preencheu — nunca uma estimativa da IA.
export function calcularProgressoEdital(materias) {
  const todosItens = materias.flatMap((m) => m.syllabus_items ?? [])
  if (todosItens.length === 0) return { percentual: 0, itensTotal: 0, itensConsolidados: 0 }

  const pontosPossiveis = todosItens.length * 3
  const pontosFeitos = todosItens.reduce(
    (soma, item) => soma + (item.teoria_feita ? 1 : 0) + (item.questoes_feitas ? 1 : 0) + (item.revisao_feita ? 1 : 0),
    0,
  )

  const itensConsolidados = todosItens.filter((i) => i.teoria_feita && i.questoes_feitas && i.revisao_feita).length

  return {
    percentual: Math.round((pontosFeitos / pontosPossiveis) * 100),
    itensTotal: todosItens.length,
    itensConsolidados,
  }
}

export function calcularProgressoMateria(materia) {
  const itens = materia.syllabus_items ?? []
  if (itens.length === 0) return 0
  const pontosPossiveis = itens.length * 3
  const pontosFeitos = itens.reduce(
    (soma, item) => soma + (item.teoria_feita ? 1 : 0) + (item.questoes_feitas ? 1 : 0) + (item.revisao_feita ? 1 : 0),
    0,
  )
  return Math.round((pontosFeitos / pontosPossiveis) * 100)
}
