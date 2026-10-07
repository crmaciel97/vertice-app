import { useEffect, useState } from 'react'
import { rewardsApi } from '../../services/rewardsApi.js'
import { Simbolo } from '../../components/Logo.jsx'

const LABEL_MOTIVO = {
  hora_estudo: 'Hora de estudo',
  questao_certa: 'Questão certa',
  simulado_concluido: 'Simulado concluído',
  revisao_concluida: 'Revisão concluída',
  redacao_avaliada: 'Redação avaliada',
  resgate_recompensa: 'Resgate de recompensa',
  ajuste_manual: 'Ajuste manual',
}

// Gamificação (seção 8.14): sistema de V-Points com saldo real — o aluno ganha pontos
// por ações concretas (ver tabela abaixo) e gasta pra resgatar recompensas. Antes só
// existia uma barra de progresso por regra, sem saldo acumulado nem resgate de verdade;
// agora "quanto tenho" e "quanto custa" são números simples e diretos.
export default function Recompensas() {
  const [dados, setDados] = useState(null)
  const [extrato, setExtrato] = useState(null)
  const [mostrarExtrato, setMostrarExtrato] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [criando, setCriando] = useState(false)
  const [resgatando, setResgatando] = useState(null)
  const [erro, setErro] = useState(null)
  const [form, setForm] = useState({ nome: '', custoVpoints: '' })

  useEffect(() => {
    rewardsApi.listar().then((d) => {
      setDados(d)
      setCarregando(false)
    })
  }, [])

  function abrirExtrato() {
    setMostrarExtrato(true)
    if (!extrato) rewardsApi.extrato().then(setExtrato)
  }

  async function criar(e) {
    e.preventDefault()
    if (!form.nome.trim() || !form.custoVpoints) return
    const nova = await rewardsApi.criar({ nome: form.nome, custoVpoints: Number(form.custoVpoints) })
    setDados((d) => ({ ...d, recompensas: [...d.recompensas, nova].sort((a, b) => a.custo_vpoints - b.custo_vpoints) }))
    setForm({ nome: '', custoVpoints: '' })
    setCriando(false)
  }

  async function remover(id) {
    await rewardsApi.remover(id)
    setDados((d) => ({ ...d, recompensas: d.recompensas.filter((r) => r.id !== id) }))
  }

  async function resgatar(reward) {
    setErro(null)
    setResgatando(reward.id)
    try {
      const { novoSaldo } = await rewardsApi.resgatar(reward.id)
      setDados((d) => ({ ...d, saldo: novoSaldo, totalResgates: d.totalResgates + 1 }))
    } catch (err) {
      setErro(err.message)
    } finally {
      setResgatando(null)
    }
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

      <div className="card mt-6 border-performance-green/30 bg-performance-green/5 text-center">
        <p className="eyebrow justify-center flex">SEU SALDO</p>
        <p className="mt-2 font-mono text-5xl font-bold text-performance-green">{dados.saldo}</p>
        <p className="mt-1 text-sm text-muted">V-Points · {dados.totalResgates} resgate(s) já feito(s)</p>
        <button onClick={abrirExtrato} className="mt-3 text-xs text-electric-cyan hover:underline">
          Ver extrato
        </button>
      </div>

      {mostrarExtrato && (
        <div className="card mt-4 border-slate-2">
          <div className="flex items-center justify-between">
            <p className="eyebrow">EXTRATO DE PONTOS</p>
            <button onClick={() => setMostrarExtrato(false)} className="text-xs text-muted hover:text-offwhite">
              Fechar
            </button>
          </div>
          {!extrato ? (
            <p className="mt-3 text-xs text-muted">Carregando...</p>
          ) : extrato.length === 0 ? (
            <p className="mt-3 text-xs text-muted">Nenhum ponto registrado ainda.</p>
          ) : (
            <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
              {extrato.map((e) => (
                <div key={e.id} className="flex items-center justify-between text-xs">
                  <span className="text-muted">
                    {LABEL_MOTIVO[e.motivo] ?? e.motivo} · {new Date(e.criado_em).toLocaleDateString('pt-BR')}
                  </span>
                  <span className={e.pontos > 0 ? 'font-mono text-performance-green' : 'font-mono text-danger'}>
                    {e.pontos > 0 ? '+' : ''}
                    {e.pontos}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card mt-4 border-slate-2">
        <p className="eyebrow">COMO GANHAR PONTOS</p>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-muted sm:grid-cols-3">
          <span>Hora de estudo: <span className="text-offwhite">+{dados.tabelaPontos.hora_estudo}/h</span></span>
          <span>Questão certa: <span className="text-offwhite">+{dados.tabelaPontos.questao_certa}</span></span>
          <span>Simulado concluído: <span className="text-offwhite">+{dados.tabelaPontos.simulado_concluido}</span></span>
          <span>Revisão concluída: <span className="text-offwhite">+{dados.tabelaPontos.revisao_concluida}</span></span>
          <span>Redação avaliada: <span className="text-offwhite">+{dados.tabelaPontos.redacao_avaliada}</span></span>
        </div>
      </div>

      {erro && <p className="mt-4 text-sm text-danger">{erro}</p>}

      <div className="mt-6 space-y-3">
        {dados.recompensas.map((r) => {
          const podeResgatar = dados.saldo >= r.custo_vpoints
          return (
            <div key={r.id} className="card border-slate-2">
              <div className="flex items-center justify-between">
                <p className="font-display font-semibold">{r.nome}</p>
                <span className="font-mono text-sm text-performance-green">{r.custo_vpoints} VP</span>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate">
                <div
                  className="h-full bg-performance-green transition-all"
                  style={{ width: `${Math.min(100, Math.round((dados.saldo / r.custo_vpoints) * 100))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  onClick={() => resgatar(r)}
                  disabled={!podeResgatar || resgatando === r.id}
                  className="btn-primary px-4 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {resgatando === r.id ? 'Resgatando...' : podeResgatar ? 'Resgatar' : `Faltam ${r.custo_vpoints - dados.saldo} VP`}
                </button>
                <button onClick={() => remover(r.id)} className="text-xs text-muted hover:text-danger">
                  remover
                </button>
              </div>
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
            <input
              type="number"
              value={form.custoVpoints}
              onChange={(e) => setForm((f) => ({ ...f, custoVpoints: e.target.value }))}
              placeholder="Custo em V-Points"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
            />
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
