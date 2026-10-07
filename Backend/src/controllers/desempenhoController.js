import { calcularDesempenho } from '../services/desempenho.js'

export async function obterDesempenho(req, res) {
  const periodo = req.query.periodo ?? '30d'
  const { targetExamId } = req.query
  if (!['7d', '30d', '90d', 'tudo'].includes(periodo)) {
    return res.status(400).json({ erro: 'periodo inválido. Use 7d, 30d, 90d ou tudo.' })
  }

  const dados = await calcularDesempenho(req.usuario.id, periodo, targetExamId || null)
  res.json(dados)
}
