import { calcularBancoDeHoras } from '../services/bancoDeHoras.js'
import { calcularPlanejadoXRealizado } from '../services/planejadoXRealizado.js'

export async function obterBancoDeHoras(req, res) {
  const dados = await calcularBancoDeHoras(req.usuario.id)
  res.json(dados)
}

export async function obterPlanejadoXRealizado(req, res) {
  const dados = await calcularPlanejadoXRealizado(req.usuario.id)
  res.json(dados)
}
