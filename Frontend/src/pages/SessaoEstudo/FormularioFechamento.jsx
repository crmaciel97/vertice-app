import { useState } from 'react'
import Input from '../../components/Input.jsx'

const ESCALA = [1, 2, 3, 4, 5]

function SeletorEscala({ label, valor, aoMudar }) {
  return (
    <div>
      <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">{label}</span>
      <div className="flex gap-2">
        {ESCALA.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => aoMudar(n)}
            className={`h-9 w-9 rounded-lg border font-mono text-sm transition ${
              valor === n ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

// Ao final da sessão (seção 8.7): quanto estudou, páginas, questões, acertos,
// dificuldade percebida, quanto lembra, anotação livre e o ponto de parada exato —
// esses dados retroalimentam o Motor Vértice na próxima priorização.
export default function FormularioFechamento({ tempoFormatado, aoConfirmar, enviando }) {
  const [form, setForm] = useState({
    paginasLidas: '',
    questoesFeitas: '',
    questoesAcertos: '',
    dificuldadePercebida: null,
    retencaoPercebida: null,
    anotacao: '',
    pontoDeParada: '',
  })

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  function aoEnviar(e) {
    e.preventDefault()
    aoConfirmar({
      paginasLidas: form.paginasLidas ? Number(form.paginasLidas) : null,
      questoesFeitas: form.questoesFeitas ? Number(form.questoesFeitas) : null,
      questoesAcertos: form.questoesAcertos ? Number(form.questoesAcertos) : null,
      dificuldadePercebida: form.dificuldadePercebida,
      retencaoPercebida: form.retencaoPercebida,
      anotacao: form.anotacao || null,
      pontoDeParada: form.pontoDeParada || null,
    })
  }

  return (
    <form onSubmit={aoEnviar} className="card border-slate-2">
      <p className="eyebrow">FIM DA SESSÃO</p>
      <h2 className="mt-2 font-display text-xl font-bold">Como foi esse estudo?</h2>
      <p className="mt-1 font-mono text-sm text-electric-cyan">Tempo líquido: {tempoFormatado}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input label="Páginas lidas" type="number" min="0" value={form.paginasLidas} onChange={(e) => set('paginasLidas', e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Input label="Questões" type="number" min="0" value={form.questoesFeitas} onChange={(e) => set('questoesFeitas', e.target.value)} />
          <Input label="Acertos" type="number" min="0" value={form.questoesAcertos} onChange={(e) => set('questoesAcertos', e.target.value)} />
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <SeletorEscala label="Dificuldade percebida" valor={form.dificuldadePercebida} aoMudar={(v) => set('dificuldadePercebida', v)} />
        <SeletorEscala label="Quanto você lembra?" valor={form.retencaoPercebida} aoMudar={(v) => set('retencaoPercebida', v)} />
      </div>

      <div className="mt-5">
        <label className="block">
          <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">Onde você parou (ponto exato)</span>
          <input
            value={form.pontoDeParada}
            onChange={(e) => set('pontoDeParada', e.target.value)}
            placeholder="Ex: página 42, questão 15 da lista..."
            className="w-full rounded-lg border border-slate-2 bg-obsidian px-4 py-2.5 text-sm text-offwhite placeholder:text-muted focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-4">
        <label className="block">
          <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">Anotação livre (opcional)</span>
          <textarea
            value={form.anotacao}
            onChange={(e) => set('anotacao', e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-2 bg-obsidian px-4 py-2.5 text-sm text-offwhite placeholder:text-muted focus:outline-none"
          />
        </label>
      </div>

      <button type="submit" disabled={enviando} className="btn-primary mt-6 w-full disabled:opacity-60">
        {enviando ? 'Salvando...' : 'Concluir sessão'}
      </button>
    </form>
  )
}
