import { calcularContagemQuestoes } from '../services/contagemQuestoes.js'

// GET /questoes/contagem?desde=2026-01-01 — total de questões feitas (exercícios
// avulsos + simulados), separado por origem. "desde" opcional filtra o período (ex:
// últimos 30 dias); sem o parâmetro, é o total histórico.
export async function obterContagem(req, res) {
  const { desde } = req.query
  const contagem = await calcularContagemQuestoes(req.usuario.id, desde || null)
  res.json(contagem)
}
