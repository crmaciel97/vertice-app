const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTOS = ['00', '15', '30', '45']

// Substitui o <input type="time"> nativo (cujo picker do navegador foge totalmente
// da identidade visual do Vértice) por dois <select> simples com o mesmo estilo dos
// outros campos do formulário. Valor e onChange seguem o formato "HH:MM" como um input
// de hora normal, então o resto do formulário não precisa saber da troca.
export default function SeletorHora({ label, value, onChange }) {
  const [horaAtual = '00', minutoAtual = '00'] = (value || '00:00').split(':')

  function atualizar(hora, minuto) {
    onChange(`${hora}:${minuto}`)
  }

  return (
    <div>
      {label && <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">{label}</span>}
      <div className="flex items-center gap-1.5 rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5">
        <select
          value={horaAtual}
          onChange={(e) => atualizar(e.target.value, minutoAtual)}
          className="bg-transparent px-1 py-1 text-sm text-offwhite focus:outline-none"
        >
          {HORAS.map((h) => (
            <option key={h} value={h} className="bg-graphite">
              {h}
            </option>
          ))}
        </select>
        <span className="text-muted">:</span>
        <select
          value={minutoAtual}
          onChange={(e) => atualizar(horaAtual, e.target.value)}
          className="bg-transparent px-1 py-1 text-sm text-offwhite focus:outline-none"
        >
          {MINUTOS.map((m) => (
            <option key={m} value={m} className="bg-graphite">
              {m}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
