// Item 15: recompensas prontas que todo usuário recebe ao acessar a aba pela primeira
// vez, com regra de conquista e meta já definidas — evita que o usuário crie recompensas
// fáceis demais (autossabotagem) porque já existe uma referência calibrada.
export const RECOMPENSAS_MODELO = [
  { nome: '30 min de lazer', custoVpoints: 50, regraConquista: 'horas_estudo', metaConquista: 2 },
  { nome: '1 episódio de série', custoVpoints: 150, regraConquista: 'horas_estudo', metaConquista: 6 },
  { nome: 'Pedir comida favorita', custoVpoints: 300, regraConquista: 'atividade_concluida', metaConquista: 10 },
  { nome: 'Dia de folga sem culpa', custoVpoints: 800, regraConquista: 'materia_concluida', metaConquista: 1 },
  { nome: 'Compra pequena (até R$50)', custoVpoints: 500, regraConquista: 'acerto_simulado', metaConquista: 80 },
]

export const LABEL_REGRA_CONQUISTA = {
  horas_estudo: 'Horas de estudo acumuladas',
  acerto_simulado: 'Taxa de acerto em simulados (%)',
  atividade_concluida: 'Atividades concluídas (sessões)',
  materia_concluida: 'Matérias 100% consolidadas',
  manual: 'Manual — você decide quando conquistou',
}

export const EXPLICACAO_ANTISSABOTAGEM =
  'Escolha uma regra objetiva (horas de estudo, acerto em simulados, atividades concluídas ou matéria concluída) ' +
  'em vez de "manual" sempre que possível. Recompensas fáceis demais tiram a força do sistema — ' +
  'calibre a meta pensando em algo que realmente exige esforço sustentado, não numa sessão só.'
