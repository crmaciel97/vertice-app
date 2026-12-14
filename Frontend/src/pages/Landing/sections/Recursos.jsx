import { TelaEdital, TelaQuestao, TelaDesempenho } from '../../../components/site/TelasProduto.jsx'

// Recursos em blocos alternados (texto e tela), não em grade de cartões iguais.
const BLOCOS = [
  {
    rotulo: 'Edital em checklist',
    titulo: 'Você vê quanto do edital já cobriu.',
    texto:
      'Cada tópico estudado é marcado no checklist. O progresso aparece por matéria, então fica claro o que está adiantado e o que ainda nem começou.',
    Tela: TelaEdital,
  },
  {
    rotulo: 'Questões e simulados',
    titulo: 'Questões de provas anteriores, com a origem indicada.',
    texto:
      'Monte simulados com questões do banco ou gere questões de treino por IA, que aparecem marcadas como IA. No resultado, você leva as que errou para o caderno de erros.',
    Tela: TelaQuestao,
  },
  {
    rotulo: 'Desempenho',
    titulo: 'Onde você está perdendo ponto.',
    texto:
      'Acerto por matéria e horas estudadas por semana. Os assuntos em que você vai mal nos simulados sobem na fila do Hoje.',
    Tela: TelaDesempenho,
  },
]

export default function Recursos() {
  return (
    <section id="recursos" className="scroll-mt-20 border-t border-slate px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">O que tem dentro</p>
        <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight md:text-4xl">
          O painel que você abre todo dia antes de estudar.
        </h2>

        <div className="mt-14 space-y-16 md:space-y-24">
          {BLOCOS.map(({ rotulo, titulo, texto, Tela }, i) => (
            <div key={rotulo} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className={i % 2 === 1 ? 'md:order-2' : ''}>
                <p className="eyebrow text-muted">{rotulo}</p>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight">{titulo}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-muted">{texto}</p>
              </div>
              <Tela className="w-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
