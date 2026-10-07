import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

const DIAS = [
  { valor: 0, label: 'Domingo' },
  { valor: 1, label: 'Segunda' },
  { valor: 2, label: 'Terça' },
  { valor: 3, label: 'Quarta' },
  { valor: 4, label: 'Quinta' },
  { valor: 5, label: 'Sexta' },
  { valor: 6, label: 'Sábado' },
]

// Pergunta 6: dias preferenciais de descanso — descanso como variável de performance,
// não só prêmio de gamificação (ideia de William Douglas, seção 1 do documento mestre).
export default function EtapaDescanso({ respostas, atualizar, avancar, voltar }) {
  function alternar(dia) {
    const atual = respostas.diasDescanso
    atualizar('diasDescanso', atual.includes(dia) ? atual.filter((d) => d !== dia) : [...atual, dia])
  }

  function aoEnviar(e) {
    e.preventDefault()
    avancar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">5 DE 8 · DESCANSO</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Quais dias você prefere descansar?</h1>
      <p className="mt-2 text-sm text-muted">Descanso planejado evita queima e faz parte do seu ciclo — não é falha.</p>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {DIAS.map((d) => (
          <button
            type="button"
            key={d.valor}
            onClick={() => alternar(d.valor)}
            className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
              respostas.diasDescanso.includes(d.valor)
                ? 'border-performance-green bg-performance-green/10 text-performance-green'
                : 'border-slate-2 text-muted hover:text-offwhite'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      <NavegacaoEtapa voltar={voltar} />
    </form>
  )
}
