import { useEffect, useState } from 'react'
import { rewardsApi } from '../../services/rewardsApi.js'
import { Simbolo } from '../../components/Logo.jsx'

const REGRAS = [
  { valor: 'horas_estudo', label: 'Horas de estudo acumuladas', unidade: 'h' },
  { valor: 'acerto_simulado', label: 'Taxa de acerto em simulados (%)', unidade: '%' },
  { valor: 'atividade_concluida', label: 'Atividades concluídas (sessões)', unidade: '' },
  { valor: 'materia_concluida', label: 'Matérias 100% consolidadas', unidade: '' },
  { valor: 'manual', label: 'Manual — você decide quando conquistou', unidade: '' },
]

// Gamificação (seção 8.14 + item 15 do feedback): recompensas já vêm com modelos
// prontos calibrados, e cada uma tem uma regra objetiva de conquista (horas de estudo,
// acerto em simulados, atividade concluída, matéria concluída) — nunca fácil demais,
// para o usuário não se autossabotar.
export default function Recompensas() {
  const [dados, setDados] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [criando, setCriando] = useState(false)
  const [form, setForm] = useState({ nome: '', custoVpoints: '', regraConquista: 'horas_estudo', metaConquista: '' })

  useEffect(() => {
    rewardsApi.listar().then((d) => {
      setDados(d)
      setCarregando(false)
    })
  }, [])

  async function criar(e) {
    e.preventDefault()
    if (!form.nome.trim() || !form.custoVpoints) return
    const nova = await rewardsApi.criar({
      nome: form.nome,
      custoVpoints: Number(form.custoVpoints),
      regraConquista: form.regraConquista,
      metaConquista: form.metaConquista ? Number(form.metaConquista) : null,
    })
    setDados((d) => ({ ...d, recompensas: [{ ...nova, progressoAtual: 0 }, ...d.recompensas] }))
    setForm({ nome: '', custoVpoints: '', regraConquista: 'horas_estudo', metaConquista: '' })
    setCriando(false)
  }

  async function remover(id) {
    await rewardsApi.remover(id)
    setDados((d) => ({ ...d, recompensas: d.recompensas.filter((r) => r.id !== id) }))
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
      <p className="eyebrow">RECOMPENSAS</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Suas recompensas</h1>

      <div className="mt-4 rounded-lg border border-amber/30 bg-amber/5 px-4 py-3 text-xs text-amber">{dados.explicacaoAntissabotagem}</div>

      <div className="mt-6 space-y-3">
        {dados.recompensas.map((r) => {
          const regra = REGRAS.find((rg) => rg.valor === r.regra_conquista)
          const progresso =
            r.meta_conquista > 0 && r.progressoAtual !== null ? Math.min(100, Math.round((r.progressoAtual / r.meta_conquista) * 100)) : null

          return (
            <div key={r.id} className="card border-slate-2">
              <div className="flex items-center justify-between">
                <p className="font-display font-semibold">{r.nome}</p>
                <span className="font-mono text-sm text-performance-green">{r.custo_vpoints} VP</span>
              </div>

              {regra && r.regra_conquista !== 'manual' && (
                <>
                  <p className="mt-1 text-xs text-muted">
                    {regra.label} · meta: {r.meta_conquista}
                    {regra.unidade}
                  </p>
                  {progresso !== null && (
                    <>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate">
                        <div className="h-full bg-performance-green transition-all" style={{ width: `${progresso}%` }} />
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-muted">
                        {r.progressoAtual}
                        {regra.unidade} / {r.meta_conquista}
                        {regra.unidade}
                      </p>
                    </>
                  )}
                </>
              )}
              {r.regra_conquista === 'manual' && <p className="mt-1 text-xs text-muted">Conquista manual — você decide quando resgatar.</p>}

              <button onClick={() => remover(r.id)} className="mt-3 text-xs text-muted hover:text-danger">
                remover
              </button>
            </div>
          )
        })}
      </div>

      {criando ? (
        <form onSubmit={criar} className="card mt-6 border-slate-2">
          <p className="eyebrow">NOVA RECOMPENSA</p>
          <div className="mt-3 grid gap-3">
            <input
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              placeholder="Ex: 1 episódio de série"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={form.custoVpoints}
                onChange={(e) => setForm((f) => ({ ...f, custoVpoints: e.target.value }))}
                placeholder="Custo em VP"
                className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
              />
              <input
                type="number"
                value={form.metaConquista}
                onChange={(e) => setForm((f) => ({ ...f, metaConquista: e.target.value }))}
                placeholder="Meta da regra"
                className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
              />
            </div>
            <select
              value={form.regraConquista}
              onChange={(e) => setForm((f) => ({ ...f, regraConquista: e.target.value }))}
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
            >
              {REGRAS.map((r) => (
                <option key={r.valor} value={r.valor}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setCriando(false)} className="text-sm text-muted hover:text-offwhite">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Criar recompensa
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => setCriando(true)} className="btn-primary mt-6 w-full">
          + Criar recompensa
        </button>
      )}
    </div>
  )
}
