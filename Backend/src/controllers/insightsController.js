import { gerarInsightCronograma, aplicarSugestaoCronograma } from '../services/insightsCronograma.js'
import { materiasParaPriorizar, assuntosParados } from '../services/insightsDesempenho.js'

export async function obterInsightCronograma(req, res) {
  const insight = await gerarInsightCronograma(req.usuario.id)
  res.json(insight)
}

export async function aplicarInsightCronograma(req, res) {
  const { blocoIds } = req.body
  if (!Array.isArray(blocoIds) || blocoIds.length === 0) {
    return res.status(400).json({ erro: 'blocoIds é obrigatório e não pode ser vazio.' })
  }

  const resultado = await aplicarSugestaoCronograma(req.usuario.id, blocoIds)
  res.json(resultado)
}

// Item pedido pelo usuário: Insights não pode ficar só no cronograma — precisa apontar
// matérias fracas (cobertura + classificação forte/fraco) e assuntos parados há muito
// tempo sem revisão, cruzando dados que já existem no Edital e no Motor Vértice.
export async function obterInsightDesempenho(req, res) {
  const { targetExamId } = req.query
  if (!targetExamId) return res.status(400).json({ erro: 'targetExamId é obrigatório.' })

  const [materias, assuntos] = await Promise.all([
    materiasParaPriorizar(req.usuario.id, targetExamId),
    assuntosParados(req.usuario.id, targetExamId),
  ])

  res.json({ materiasParaPriorizar: materias, assuntosParados: assuntos })
}
