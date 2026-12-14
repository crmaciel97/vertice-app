import { useEffect, useState } from 'react'
import { rewardsApi } from '../../services/rewardsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import Icone from '../../components/Icone.jsx'

const LABEL_MOTIVO = {
  hora_estudo: 'Hora de estudo',
  questao_certa: 'Questão certa',
  simulado_concluido: 'Simulado concluído',
  revisao_concluida: 'Revisão concluída',
  redacao_avaliada: 'Redação avaliada',
  resgate_recompensa: 'Resgate de recompensa',
  ajuste_manual: 'Ajuste manual',
}

// Cada categoria de benefício vira um ícone + emoji, para a recompensa parecer concreta
// (o aluno "vê" a praia, o cinema, o jogo) em vez de uma linha de texto genérica.
const CATEGORIAS = {
  lazer: { icone: 'sol', label: 'Lazer' },
  social: { icone: 'presente', label: 'Social' },
  cinema: { icone: 'play', label: 'Cinema' },
  praia: { icone: 'sol', label: 'Praia' },
  esporte: { icone: 'alvo', label: 'Esporte' },
  jogo: { icone: 'play', label: 'Game' },
  comida: { icone: 'presente', label: 'Comida' },
  compra: { icone: 'presente', label: 'Compra' },
  descanso: { icone: 'sol', label: 'Descanso' },
  viagem: { icone: 'bussola', label: 'Viagem' },
  outro: { icone: 'presente', label: 'Outro' },
}

const OPCOES_CATEGORIA = Object.entries(CATEGORIAS).map(([valor, c]) => ({ valor, ...c }))

// Converte um custo em V-Points numa estimativa de esforço legível ("≈ 12h de estudo"),
// usando a taxa de hora de estudo da tabela de pontos. Torna o custo tangível.
function esforcoEquivalente(vpointsFaltando, tabelaPontos) {
  const porHora = tabelaPontos?.hora_estudo || 10
  const horas = vpointsFaltando / porHora
  if (horas <= 0) return null
  if (horas < 1) return `${Math.ceil(horas * 60)} min de estudo`
  return `~${Math.round(horas)}h de estudo`
}

export default function Recompensas() {
  const [dados, setDados] = useState(null)
  const [extrato, setExtrato] = useState(null)
  const [mostrarExtrato, setMostrarExtrato] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [criando, setCriando] = useState(false)
  const [resgatando, setResgatando] = useState(null)
  const [erro, setErro] = useState(null)
  const [celebrar, setCelebrar] = useState(null)
  const [form, setForm] = useState({ nome: '', custoVpoints: '', categoria: 'lazer' })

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
    const nova = await rewardsApi.criar({
      nome: form.nome,
      custoVpoints: Number(form.custoVpoints),
      categoria: form.categoria,
    })
    setDados((d) => ({ ...d, recompensas: [...d.recompensas, nova].sort((a, b) => a.custo_vpoints - b.custo_vpoints) }))
    setForm({ nome: '', custoVpoints: '', categoria: 'lazer' })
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
      setCelebrar(reward)
      setTimeout(() => setCelebrar(null), 2600)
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
      <h1 className="mt-2 font-display text-3xl font-bold">
        Estude. Conquiste. <span className="text-performance-green">Aproveite sem culpa.</span>
      </h1>
      <p className="mt-2 text-sm text-muted">
        Cada hora de estudo, questão e simulado vira esforço acumulado. Use esse esforço para liberar o que você ama fazer —
        quando você merece de verdade.
      </p>

      {/* Saldo de esforço */}
      <div className="card mt-6 border-performance-green/30 bg-performance-green/5 text-center ring-1 ring-performance-green/30">
        <p className="eyebrow justify-center flex">SEU ESFORÇO ACUMULADO</p>
        <p className="mt-2 font-mono text-5xl font-bold text-performance-green">{dados.saldo}</p>
        <p className="mt-1 text-sm text-muted">V-Points · {dados.totalResgates} benefício(s) já liberado(s)</p>
        <button onClick={abrirExtrato} className="mt-3 text-xs text-electric-cyan hover:underline">
          Ver de onde vieram meus pontos
        </button>
      </div>

      {mostrarExtrato && (
        <div className="card mt-4 border-slate-2">
          <div className="flex items-center justify-between">
            <p className="eyebrow">EXTRATO DE ESFORÇO</p>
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
        <p className="eyebrow">COMO ACUMULAR ESFORÇO</p>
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
          const cat = CATEGORIAS[r.categoria] ?? CATEGORIAS.outro
          const podeResgatar = dados.saldo >= r.custo_vpoints
          const faltam = Math.max(0, r.custo_vpoints - dados.saldo)
          const progresso = Math.min(100, Math.round((dados.saldo / r.custo_vpoints) * 100))
          const esforco = esforcoEquivalente(faltam, dados.tabelaPontos)
          return (
            <div
              key={r.id}
              className={`card border-slate-2 transition-all ${podeResgatar ? 'border-performance-green/40 ring-1 ring-performance-green/30' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl border border-slate-2 bg-obsidian/60 text-muted">
                    <Icone nome={cat.icone} className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display font-semibold leading-tight">{r.nome}</p>
                    <span className="mt-0.5 inline-block font-mono text-[10px] uppercase tracking-wide text-muted">
                      {cat.label}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-sm text-performance-green">{r.custo_vpoints} VP</span>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate">
                <div
                  className={`h-full transition-all ${podeResgatar ? 'bg-performance-green' : 'bg-electric-cyan'}`}
                  style={{ width: `${progresso}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between">
                {podeResgatar ? (
                  <button
                    onClick={() => resgatar(r)}
                    disabled={resgatando === r.id}
                    className="btn-primary px-4 py-1.5 text-xs disabled:opacity-40"
                  >
                    {resgatando === r.id ? 'Liberando...' : 'Liberar benefício'}
                  </button>
                ) : (
                  <p className="text-xs text-muted">
                    Faltam <span className="font-mono text-offwhite">{faltam} VP</span>
                    {esforco && <span className="text-muted"> ≈ {esforco}</span>}
                  </p>
                )}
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
          <p className="eyebrow">NOVO BENEFÍCIO</p>
          <p className="mt-1 text-xs text-muted">O que você quer liberar quando merecer? Defina o esforço necessário.</p>

          <div className="mt-3 grid gap-3">
            <input
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              placeholder="Ex: Ir à praia no domingo"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:border-performance-green/50 focus:outline-none"
            />

            <div className="flex flex-wrap gap-1.5">
              {OPCOES_CATEGORIA.map((c) => (
                <button
                  type="button"
                  key={c.valor}
                  onClick={() => setForm((f) => ({ ...f, categoria: c.valor }))}
                  className={`rounded-full border px-2.5 py-1 text-xs transition ${
                    form.categoria === c.valor
                      ? 'border-performance-green/50 bg-performance-green/10 text-performance-green'
                      : 'border-slate-2 text-muted hover:text-offwhite'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <input
              type="number"
              min="1"
              value={form.custoVpoints}
              onChange={(e) => setForm((f) => ({ ...f, custoVpoints: e.target.value }))}
              placeholder="Esforço necessário (V-Points)"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:border-performance-green/50 focus:outline-none"
            />
            {form.custoVpoints > 0 && (
              <p className="text-xs text-muted">
                ≈ {esforcoEquivalente(Number(form.custoVpoints), dados.tabelaPontos)} para liberar.
              </p>
            )}
          </div>

          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setCriando(false)} className="text-sm text-muted hover:text-offwhite">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Criar benefício
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => setCriando(true)} className="btn-primary mt-6 w-full">
          <Icone nome="presente" className="h-4 w-4" /> Criar um benefício
        </button>
      )}

      {/* Celebração ao liberar */}
      {celebrar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setCelebrar(null)}>
          <div className="absolute inset-0 animate-fade-in bg-obsidian/80" />
          <div className="card relative animate-fade-up border-performance-green/40 text-center ring-1 ring-performance-green/30">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-performance-green/40 text-performance-green">
              <Icone nome={(CATEGORIAS[celebrar.categoria] ?? CATEGORIAS.outro).icone} className="h-7 w-7" />
            </div>
            <p className="mt-3 font-display text-xl font-bold text-performance-green">Benefício liberado!</p>
            <p className="mt-1 text-sm text-offwhite">{celebrar.nome}</p>
            <p className="mt-2 text-xs text-muted">Você estudou por isso. Aproveite sem culpa.</p>
          </div>
        </div>
      )}
    </div>
  )
}
