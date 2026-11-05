// Fonte única dos planos — usada pela landing (seção Planos), pela página /pricing e
// pela tela de trial expirado. Preço mensal em reais; o anual aplica ~2 meses grátis
// (fator 10/12).
//
// ATENÇÃO: o valor REALMENTE cobrado sai do backend (Backend/src/services/planosAssinatura.js),
// nunca daqui — isto é só exibição. Mantenha os preços dos dois lados coerentes.
export const PLANOS = [
  {
    id: 'essencial',
    nome: 'Essencial',
    precoMensal: 39.9,
    destaque: false,
    resumo: 'Para começar com organização de verdade.',
    recursos: [
      '1 concurso ativo',
      'Agenda + Ciclo Inteligente',
      'Cronômetro de sessão',
      'Edital em checklist',
      'Metas e revisões',
      'Dashboard básico',
      'Gamificação (V-Points) e recompensas',
      'Flashcards com repetição espaçada',
    ],
  },
  {
    id: 'performance',
    nome: 'Performance',
    precoMensal: 69.9,
    destaque: true,
    resumo: 'O plano completo para quem está na reta.',
    recursos: [
      'Tudo do Essencial, e mais:',
      'Até 3 concursos',
      'Extração de edital por IA',
      'Tutor IA de questões (com fórmulas e gráficos)',
      'Simulados com provas reais + por IA',
      'Caderno de Erros com ciclo de superação',
      'Analytics avançado e projeção de conclusão',
      'Correção de redação por IA',
      'Integração com Google Calendar',
    ],
  },
  {
    id: 'elite',
    nome: 'Elite',
    precoMensal: 119.9,
    destaque: false,
    resumo: 'Dedicação exclusiva, sem limites.',
    recursos: [
      'Tudo do Performance, e mais:',
      'Concursos ilimitados',
      'Simulados sob uso justo',
      'Análises por banca/assunto',
      'Cenários "e se?"',
      'Relatório semanal executivo',
      'Exportação de dados',
      'Atendimento prioritário',
    ],
  },
]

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

// Preço mensal equivalente quando pago no anual (~2 meses grátis). Recebe o preço base
// (que pode já estar com desconto) para compor corretamente com a Black Friday.
export function precoMensalNoAnual(precoMensal) {
  return (precoMensal * 10) / 12
}
