// Cores da agenda: distingue visualmente cada DISCIPLINA e cada TIPO de atividade, para
// a grade (sobretudo a gerada automaticamente) parar de ser um bloco verde uniforme e
// indecifrável. Era o pedido do usuário: "faça distinção de cores por atividades e
// disciplinas".
//
// A cor da disciplina é DETERMINÍSTICA a partir do nome (hash → matiz HSL): a mesma
// matéria tem sempre a mesma cor, sem precisar guardar nada no banco, e matérias
// diferentes caem em matizes bem espaçados.

// Paleta de matizes bem distintos (em graus HSL), escolhida para ter contraste entre
// vizinhos e boa legibilidade sobre o fundo escuro.
const MATIZES = [145, 190, 265, 25, 330, 95, 215, 50, 300, 170, 10, 240]

function hashTexto(texto) {
  let h = 0
  for (let i = 0; i < texto.length; i++) {
    h = (h * 31 + texto.charCodeAt(i)) >>> 0
  }
  return h
}

// Retorna estilos inline (cor de fundo translúcida, borda e texto) para uma disciplina.
export function corDisciplina(nome) {
  if (!nome) return null
  const matiz = MATIZES[hashTexto(nome) % MATIZES.length]
  return {
    backgroundColor: `hsl(${matiz} 70% 55% / 0.18)`,
    borderColor: `hsl(${matiz} 70% 60% / 0.55)`,
    color: `hsl(${matiz} 85% 82%)`,
  }
}

// Marca visual do tipo de atividade — nome de ícone (components/Icone.jsx) + rótulo, para diferenciar
// Teoria / Questões / Revisão / Simulado de relance, além da cor da disciplina.
export const MARCA_ATIVIDADE = {
  teoria: { icone: 'documento', label: 'Teoria' },
  questoes: { icone: 'caneta', label: 'Questões' },
  revisao: { icone: 'repetir', label: 'Revisão' },
  simulado: { icone: 'alvo', label: 'Simulado' },
}
