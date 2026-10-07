const MODULOS = [
  { icone: '🎯', nome: 'Motor Vértice', desc: 'Algoritmo de priorização: peso no edital, desempenho, dificuldade, tempo desde a última revisão. Nunca caixa-preta — todo bloco explica "por que estudar isso agora".' },
  { icone: '📄', nome: 'Edital Inteligente', desc: 'Upload de PDF, extração automática de disciplinas e assuntos, com revisão humana obrigatória antes de salvar.' },
  { icone: '🔁', nome: 'Revisões Adaptativas', desc: 'A próxima revisão se ajusta a desempenho, erros e retenção percebida — não a um padrão fixo.' },
  { icone: '🤖', nome: 'Tutor IA de Questões', desc: 'Dê uma dica, explique, resolva comigo, ensine do zero. Cita dispositivo legal quando aplicável, nunca inventa jurisprudência.' },
  { icone: '📓', nome: 'Caderno de Erros', desc: 'Registra o motivo real do erro — interpretação, desatenção, cálculo — e gera insights acionáveis.' },
  { icone: '📅', nome: 'Calendário de Provas', desc: 'Todas as datas de prova num só lugar, com checklist: ler edital, inscrever-se, pagar taxa, imprimir comprovante, separar materiais.' },
  { icone: '📊', nome: 'Vértice Score', desc: 'Índice de organização do estudo (0–100) combinando cobertura, domínio, consistência e simulados. Nunca "chance de aprovação".' },
  { icone: '🏆', nome: 'Gamificação (V-Points)', desc: 'XP, streak e recompensas customizáveis por você — sem punir demais uma falha pontual.' },
]

export default function Modulos() {
  return (
    <section id="modulos" className="border-t border-slate px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="eyebrow">MÓDULOS</p>
          <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">Tudo que decide, mede e organiza.</h2>
          <p className="mt-4 text-muted">O Vértice não compete por conteúdo. Compete por organização, priorização e diagnóstico.</p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULOS.map((m) => (
            <div key={m.nome} className="card transition hover:border-slate-2">
              <span className="text-2xl">{m.icone}</span>
              <h3 className="mt-4 font-display font-semibold">{m.nome}</h3>
              <p className="mt-2 text-sm text-muted">{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
