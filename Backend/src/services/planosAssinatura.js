// Fonte de verdade dos preços no BACKEND. O valor cobrado SEMPRE sai daqui — nunca do
// que o Frontend manda — pra ninguém conseguir forjar um preço menor no checkout.
// O Frontend tem sua própria cópia (Frontend/src/data/planos.js) só pra exibir; os dois
// precisam ficar coerentes, então quando mexer em preço, mexa nos dois.

export const PLANOS = {
  essencial: { id: 'essencial', nome: 'Essencial', precoMensal: 39.9 },
  performance: { id: 'performance', nome: 'Performance', precoMensal: 69.9 },
  elite: { id: 'elite', nome: 'Elite', precoMensal: 119.9 },
}

// Promoção de Black Friday: 30% off, válida SOMENTE durante novembro. A regra de data
// mora aqui (no servidor) pra o desconto não depender do relógio do navegador do aluno
// — que ele poderia adiantar pra pegar o preço promocional fora da janela.
export const BLACK_FRIDAY = {
  ativa: ehNovembro,
  percentual: 30,
  rotulo: 'Black Friday',
}

// Mês 10 = novembro (getMonth é 0-based). Recebe a data por parâmetro pra ficar testável.
export function ehNovembro(agora = new Date()) {
  return agora.getMonth() === 10
}

// Preço efetivo de um plano, já aplicando a Black Friday quando estiver na janela.
// Arredonda pra 2 casas pra não mandar centavo fracionado ao Asaas.
export function precoEfetivo(planoId, agora = new Date()) {
  const plano = PLANOS[planoId]
  if (!plano) return null
  if (!ehNovembro(agora)) return plano.precoMensal
  const comDesconto = plano.precoMensal * (1 - BLACK_FRIDAY.percentual / 100)
  return Math.round(comDesconto * 100) / 100
}

// Concursos ativos por plano. O teste grátis libera o Performance, então segue o mesmo
// limite. `null` = sem limite. Quem já passou do limite (ex.: rebaixou de plano) mantém
// os concursos que tem; só não cadastra outro.
export const LIMITE_CONCURSOS = {
  trial: 3,
  essencial: 1,
  performance: 3,
  elite: null,
}

// true se o aluno ainda pode cadastrar mais um concurso ativo.
export function podeCriarConcurso(plano, ativos) {
  const limite = plano in LIMITE_CONCURSOS ? LIMITE_CONCURSOS[plano] : LIMITE_CONCURSOS.trial
  return limite === null || ativos < limite
}
