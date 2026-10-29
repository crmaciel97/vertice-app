// Recompensas-modelo que todo usuário recebe ao abrir a aba pela primeira vez.
//
// A ideia (pedido do usuário): o aluno só libera um benefício da vida real depois de
// cumprir um esforço concreto. O esforço é medido em V-Points, ganhos por ações reais
// (ver services/vPoints.js: 1h de estudo = 10 VP, questão certa = 2 VP, simulado = 20
// VP, revisão = 5 VP, redação = 15 VP). Cada modelo abaixo tem uma categoria — usada
// para o ícone e o agrupamento na interface — e um custo calibrado para exigir esforço
// real sem ser inatingível. Ex.: "Ir à praia no fim de semana" = 600 VP ≈ 60h de
// estudo (ou uma mistura de ações).
export const RECOMPENSAS_MODELO = [
  { nome: '30 min de lazer sem culpa', categoria: 'lazer', custoVpoints: 50 },
  { nome: 'Sair com os amigos', categoria: 'social', custoVpoints: 400 },
  { nome: 'Ir ao cinema', categoria: 'cinema', custoVpoints: 350 },
  { nome: 'Assistir ao jogo do seu time', categoria: 'esporte', custoVpoints: 250 },
  { nome: 'Jogar bola / seu esporte', categoria: 'esporte', custoVpoints: 250 },
  { nome: 'Uma rodada do seu game', categoria: 'jogo', custoVpoints: 200 },
  { nome: 'Pedir sua comida favorita', categoria: 'comida', custoVpoints: 300 },
  { nome: 'Ir à praia no fim de semana', categoria: 'praia', custoVpoints: 600 },
  { nome: 'Dia de folga sem culpa', categoria: 'descanso', custoVpoints: 800 },
  { nome: 'Compra pequena (até R$50)', categoria: 'compra', custoVpoints: 500 },
]
