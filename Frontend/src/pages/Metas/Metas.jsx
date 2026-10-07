import { useEffect, useState } from 'react'
import { goalsApi } from '../../services/goalsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'

const TIPOS = [
  { valor: 'horas', label: 'Horas de estudo' },
  { valor: 'questoes', label: 'Questões respondidas' },
  { valor: 'acertos', label: 'Acertos' },
  { valor: 'simulados', label: 'Simulados feitos' },
  { valor: 'revisoes', label: 'Revisões concluídas' },
]

export default function Metas() {
  const [metas, setMetas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [form, setForm] = useState({ tipo: 'horas', metaValor: '', periodo: 'semanal' })

  useEffect(() => {
    goalsApi.listar().then((m) => {
      setMetas(m)
      setCarregando(false)
    })
  }, [])

  async function criar(e) {
    e.preventDefault()
    if (!form.metaValor) return
    const nova = await goalsApi.criar({ tipo: form.tipo, metaValor: Number(form.metaValor), periodo: form.periodo })
    setMetas((prev) => [nova, ...prev])
    setForm({ tipo: 'horas', metaValor: '', periodo: 'semanal' })
  }

  async function remover(id) {
    await goalsApi.remover(id)
    setMetas((prev) => prev.filter((m) => m.id !== id))
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="eyebrow">METAS</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Suas metas</h1>

      <form onSubmit={criar} className="card mt-6 border-slate-2">
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={form.tipo}
            onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value }))}
            className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
          >
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={form.metaValor}
            onChange={(e) => setForm((f) => ({ ...f, metaValor: e.target.value }))}
            placeholder="Valor da meta"
            className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
          />
          <select
            value={form.periodo}
            onChange={(e) => setForm((f) => ({ ...f, periodo: e.target.value }))}
            className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
          >
            <option value="semanal">Semanal</option>
            <option value="mensal">Mensal</option>
          </select>
        </div>
        <button type="submit" className="btn-primary mt-3 w-full">
          + Criar meta
        </button>
      </form>

      <div className="mt-6 space-y-3">
        {metas.map((m) => {
          const progresso = m.meta_valor > 0 ? Math.min(100, Math.round((m.valor_atual / m.meta_valor) * 100)) : 0
          return (
            <div key={m.id} className="card border-slate-2">
              <div className="flex items-center justify-between">
                <p className="font-display font-medium">{TIPOS.find((t) => t.valor === m.tipo)?.label}</p>
                <button onClick={() => remover(m.id)} className="text-xs text-muted hover:text-danger">
                  remover
                </button>
              </div>
              <p className="mt-1 font-mono text-xs text-muted">
                {m.valor_atual} / {m.meta_valor} · {m.periodo}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate">
                <div className="h-full bg-performance-green transition-all" style={{ width: `${progresso}%` }} />
              </div>
            </div>
          )
        })}
      </div>

      {metas.length === 0 && (
        <div className="mt-6">
          <EstadoVazio titulo="Nenhuma meta criada ainda" descricao="Crie sua primeira meta acima." />
        </div>
      )}
    </div>
  )
}
