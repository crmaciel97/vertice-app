import { Link } from 'react-router-dom'

const PLANOS = [
  {
    nome: 'Essencial',
    preco: '39,90',
    destaque: false,
    recursos: [
      '1 concurso ativo',
      'Agenda + Ciclo Inteligente',
      'Cronômetro de sessão',
      'Edital em checklist',
      'Metas e revisões',
      'Dashboard básico',
      'Gamificação (V-Points)',
      'Use sua própria chave de IA (BYOK)',
    ],
  },
  {
    nome: 'Performance',
    preco: '69,90',
    destaque: true,
    recursos: [
      'Até 3 concursos',
      'Extração de edital por IA',
      'Analytics avançado',
      'Caderno de Erros',
      'Tutor IA de questões',
      'Simulados adaptativos',
      'Projeções e insights',
      'Integração com Google Calendar',
    ],
  },
  {
    nome: 'Elite',
    preco: '119,90',
    destaque: false,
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

export default function Planos() {
  return (
    <section id="planos" className="border-t border-slate px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="eyebrow justify-center flex">PLANOS</p>
          <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">14 dias grátis no plano Performance.</h2>
          <p className="mt-4 text-muted">Sem cartão de crédito. Cancele quando quiser. Anual com ~2 meses grátis.</p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PLANOS.map((p) => (
            <div
              key={p.nome}
              className={`flex flex-col ${
                p.destaque
                  ? 'card border-performance-green ring-glow md:-translate-y-2'
                  : 'card-hover'
              }`}
            >
              {p.destaque && (
                <span className="mb-3 w-fit rounded-full bg-performance-green/10 px-3 py-1 font-mono text-[11px] text-performance-green">
                  MAIS VENDIDO
                </span>
              )}
              <h3 className="font-display text-xl font-bold">{p.nome}</h3>
              <p className="mt-2 whitespace-nowrap">
                <span className="font-display text-2xl font-extrabold sm:text-3xl">R$ {p.preco}</span>
                <span className="text-sm text-muted">/mês</span>
              </p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {p.recursos.map((r) => (
                  <li key={r} className="flex items-start gap-2 text-sm text-muted">
                    <span className="mt-1 text-performance-green">✓</span>
                    {r}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className={p.destaque ? 'btn-primary mt-8 w-full' : 'btn-secondary mt-8 w-full'}>
                Começar grátis
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
