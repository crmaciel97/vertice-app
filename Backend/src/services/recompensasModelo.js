// Item 15: recompensas prontas que todo usuário recebe ao acessar a aba pela primeira
// vez — custo calibrado pra exigir esforço real (ver services/vPoints.js pra tabela de
// conversão: 1h de estudo = 10 VP, questão certa = 2 VP, simulado = 20 VP, revisão = 5
// VP, redação = 15 VP). Ex: "1 episódio de série" custando 150 VP exige ~15h de estudo
// (ou uma mistura de ações) — não é fácil demais, mas também não é inatingível.
export const RECOMPENSAS_MODELO = [
  { nome: '30 min de lazer', custoVpoints: 50 },
  { nome: '1 episódio de série', custoVpoints: 150 },
  { nome: 'Pedir comida favorita', custoVpoints: 300 },
  { nome: 'Dia de folga sem culpa', custoVpoints: 800 },
  { nome: 'Compra pequena (até R$50)', custoVpoints: 500 },
]
