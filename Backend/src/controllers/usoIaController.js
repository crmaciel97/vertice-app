import { obterUsoAtual } from '../services/creditosIa.js'

export async function obterUso(req, res) {
  const uso = await obterUsoAtual(req.usuario.id)
  res.json(uso)
}
