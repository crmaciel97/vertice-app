import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

const OPCOES = [
  { valor: 'integral', label: 'Trabalho período integral' },
  { valor: 'parcial', label: 'Trabalho meio período' },
  { valor: 'escala', label: 'Trabalho em escala (12x36, plantões...)' },
  { valor: 'nao_trabalha', label: 'Não trabalho atualmente' },
]

export default function EtapaTrabalho({ respostas, atualizar, avancar, voltar }) {
  function aoEnviar(e) {
    e.preventDefault()
    avancar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">3 DE 8 · ROTINA DE TRABALHO</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Qual sua situação de trabalho hoje?</h1>

      <div className="mt-6 space-y-2.5">
        {OPCOES.map((op) => (
          <label
            key={op.valor}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition ${
              respostas.situacaoTrabalho === op.valor
                ? 'border-performance-green bg-performance-green/5'
                : 'border-slate-2 hover:border-slate-2'
            }`}
          >
            <input
              type="radio"
              name="situacaoTrabalho"
              className="accent-performance-green"
              checked={respostas.situacaoTrabalho === op.valor}
              onChange={() => atualizar('situacaoTrabalho', op.valor)}
            />
            <span className="text-sm">{op.label}</span>
          </label>
        ))}
      </div>

      <NavegacaoEtapa voltar={voltar} podeAvancar={!!respostas.situacaoTrabalho} />
    </form>
  )
}
