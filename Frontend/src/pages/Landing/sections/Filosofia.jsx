const PILARES = [
  {
    titulo: 'Recuperação ativa',
    desc: 'Questões não são só avaliação — são parte do estudo. Você aprende recuperando, não só relendo.',
  },
  {
    titulo: 'Repetição espaçada adaptativa',
    desc: 'Nada de intervalo fixo "1-7-30" para tudo. A próxima revisão se ajusta ao seu desempenho real.',
  },
  {
    titulo: 'Regra de Pareto (80/20)',
    desc: 'Prioriza os temas de maior incidência nas bancas — o edital não tem peso uniforme, e seu tempo também não deveria.',
  },
  {
    titulo: 'Ciclo de estudos resiliente',
    desc: 'Sequência de matérias que continua de onde parou quando a vida real atrapalha — nunca quebra o plano.',
  },
]

export default function Filosofia() {
  return (
    <section className="border-t border-slate px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <div className="grid gap-12 md:grid-cols-2 md:items-center">
          <div>
            <p className="eyebrow">BASE CIENTÍFICA, NÃO ACHISMO</p>
            <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">
              Cada funcionalidade existe porque a ciência da aprendizagem diz que funciona.
            </h2>
            <p className="mt-4 text-muted">
              O Vértice não é mais um cronômetro. É a camada de decisão que fica por cima do seu curso — seja Gran,
              Estratégia, TEC, QConcursos ou a apostila do seu professor particular.
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate">
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80"
              alt="Pessoa estudando com caderno e laptop, ambiente focado"
              className="h-full w-full object-cover grayscale"
              loading="lazy"
            />
          </div>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2">
          {PILARES.map((p) => (
            <div key={p.titulo} className="border-l-2 border-performance-green pl-5">
              <h3 className="font-display font-semibold">{p.titulo}</h3>
              <p className="mt-1 text-sm text-muted">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
