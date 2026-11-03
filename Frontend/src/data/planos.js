// Fonte única dos planos — usada pela landing (seção Planos) e pela página /pricing.
// Preço mensal em reais; o anual aplica ~2 meses grátis (fator 10/12).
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
      'Concursos ilimitados',
      'Tudo do Performance',
      'Simulados sob uso justo',
      'Análises por banca/assunto',
      'Cenários "e se?"',
      'Relatório semanal executivo',
      'Exportação de dados',
      'Atendimento prioritário',
    ],
  },
]

// Formata reais no padrão brasileiro (sem símbolo, 2 casas).
export function formatarReais(valor) {
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// Preço mensal equivalente quando pago no anual (~2 meses grátis).
export function precoMensalNoAnual(precoMensal) {
  return (precoMensal * 10) / 12
}
