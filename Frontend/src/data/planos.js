// Fonte única dos planos — usada pela landing (seção Planos), pela página /pricing, por
// Configurações e pela tela de teste expirado. Preço mensal em reais; a cobrança é
// sempre mensal (não existe plano anual).
//
// ATENÇÃO: isto é só exibição. O valor cobrado sai de Backend/src/services/planosAssinatura.js,
// e os limites reais também moram no backend: concursos ativos (LIMITE_CONCURSOS em
// planosAssinatura.js) e créditos de IA (LIMITE_POR_PLANO em creditosIa.js). Ao mudar
// qualquer número aqui, mude lá também.

// O que todo plano tem. Só liste o que existe no produto.
export const INCLUSO_EM_TODOS = [
  'Edital em checklist, com progresso por matéria',
  'Cronograma semanal e tela Hoje',
  'Revisões espaçadas e flashcards',
  'Cronômetro de estudo',
  'Questões e simulados de provas reais',
  'Caderno de erros',
  'Desempenho por matéria', // por banca entra na Fase 3 do redesign
]

// Custo em créditos de cada uso de IA (o mesmo cobrado nos controllers do backend).
export const CUSTO_IA = { pergunta: 2, correcaoRedacao: 15, extracaoEdital: 10 }

export const PLANOS = [
  {
    id: 'essencial',
    nome: 'Essencial',
    precoMensal: 39.9,
    destaque: false,
    resumo: 'Para quem estuda para um concurso.',
    concursos: 1,
    creditosIa: 50,
    exemploIa: 'Extrair 1 edital e fazer 20 perguntas à Vértice IA',
  },
  {
    id: 'performance',
    nome: 'Performance',
    precoMensal: 69.9,
    destaque: true,
    resumo: 'Para quem divide o estudo entre concursos e usa IA toda semana.',
    concursos: 3,
    creditosIa: 300,
    exemploIa: 'Cerca de 150 perguntas à Vértice IA, ou 20 correções de redação',
  },
  {
    id: 'elite',
    nome: 'Elite',
    precoMensal: 119.9,
    destaque: false,
    resumo: 'Para quem usa IA todo dia e acompanha vários editais.',
    concursos: null,
    creditosIa: 1000,
    exemploIa: 'Cerca de 500 perguntas à Vértice IA, ou 66 correções de redação',
  },
]

// Linhas de recurso de um plano, para listas curtas (o que muda entre os planos).
export function recursosDoPlano(p) {
  return [
    p.concursos === null ? 'Concursos ilimitados' : `${p.concursos} concurso${p.concursos > 1 ? 's' : ''} ativo${p.concursos > 1 ? 's' : ''}`,
    `${p.creditosIa.toLocaleString('pt-BR')} créditos de IA por mês`,
  ]
}

// --- Black Friday (somente novembro) ---------------------------------------------
// A janela é só de exibição; a cobrança promocional é garantida pelo backend, que
// aplica o mesmo desconto validando a data no servidor (o navegador do aluno não decide
// preço). Mantenha o percentual igual ao de planosAssinatura.js no backend.
export const BLACK_FRIDAY_PERCENTUAL = 30

export function blackFridayAtiva(agora = new Date()) {
  return agora.getMonth() === 10 // 10 = novembro (getMonth é 0-based)
}

// Preço já com Black Friday aplicada, quando na janela; senão, o preço cheio.
export function precoComDesconto(precoMensal, agora = new Date()) {
  if (!blackFridayAtiva(agora)) return precoMensal
  return Math.round(precoMensal * (1 - BLACK_FRIDAY_PERCENTUAL / 100) * 100) / 100
}

// Formata reais no padrão brasileiro (sem símbolo, 2 casas).
export function formatarReais(valor) {
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
