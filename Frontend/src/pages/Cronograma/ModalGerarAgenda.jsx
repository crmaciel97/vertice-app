import { useEffect, useState } from 'react'
import { modelosEstudoApi } from '../../services/modelosEstudoApi.js'
import { cronogramaApi } from '../../services/cronogramaApi.js'

const DIAS = [
  { valor: 1, label: 'Seg' },
  { valor: 2, label: 'Ter' },
  { valor: 3, label: 'Qua' },
  { valor: 4, label: 'Qui' },
  { valor: 5, label: 'Sex' },
  { valor: 6, label: 'Sáb' },
  { valor: 0, label: 'Dom' },
]

// Mesma faixa de horário plausível de estudo usada no gerador do Backend (06h-23h) —
// mostrar 24h aqui só confundiria o aluno com horários que o gerador nunca usaria.
const HORAS_DO_DIA = Array.from({ length: 18 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`)

// Fluxo pedido pelo usuário: antes de gerar a agenda automaticamente, (1) mostrar
// quantas horas/semana serão distribuídas e deixar ajustar, (2) deixar marcar quais
// horários do dia são intocáveis (refeição, translado, trabalho fixo etc.) — e avisar
// em tempo real se o espaço livre não comporta a meta de horas escolhida.
export default function ModalGerarAgenda({ targetExamId, config, aoFechar, aoConcluir }) {
  const [horasSemanais, setHorasSemanais] = useState(config.faixaHoras?.min ?? 10)
  const [blocos, setBlocos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState(null)
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    cronogramaApi.listar().then((lista) => {
      setBlocos(lista)
      setCarregando(false)
    })
  }, [])

  function estaBloqueado(dia, hora) {
    return blocos.some((b) => b.dia_semana === dia && b.hora_inicio.slice(0, 5) === hora && b.protegido)
  }

  function temBlocoNaoProtegido(dia, hora) {
    return blocos.some((b) => b.dia_semana === dia && b.hora_inicio.slice(0, 5) === hora && !b.protegido)
  }

  async function alternarBloqueio(dia, hora) {
    const existente = blocos.find((b) => b.dia_semana === dia && b.hora_inicio.slice(0, 5) === hora)

    if (existente) {
      if (existente.protegido) {
        // já protegido: desbloqueia (vira livre de novo)
        await modelosEstudoApi.definirProtegido(existente.id, false)
        setBlocos((prev) => prev.map((b) => (b.id === existente.id ? { ...b, protegido: false } : b)))
      } else {
        // tem categoria mas não tá protegido: marca como protegido
        const atualizado = await modelosEstudoApi.definirProtegido(existente.id, true)
        setBlocos((prev) => prev.map((b) => (b.id === existente.id ? { ...b, ...atualizado } : b)))
      }
      return
    }

    // slot vazio: cria um bloco "livre" já protegido, só pra marcar o horário como bloqueado
    const [h, m] = hora.split(':').map(Number)
    const fim = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    const novo = await cronogramaApi.criar(dia, hora, fim, 'livre')
    const atualizado = await modelosEstudoApi.definirProtegido(novo.id, true)
    setBlocos((prev) => [...prev, { ...novo, ...atualizado }])
  }

  const slotsBloqueados = blocos.filter((b) => b.protegido).length
  const totalSlots = DIAS.length * HORAS_DO_DIA.length
  const slotsLivres = totalSlots - slotsBloqueados
  const conflito = slotsLivres < horasSemanais
  const horasFaltantes = Math.max(0, horasSemanais - slotsLivres)

  async function confirmar() {
    setGerando(true)
    setErro(null)
    try {
      const r = await modelosEstudoApi.gerarAgenda(targetExamId, horasSemanais)
      setResultado(r)
      aoConcluir()
    } catch (err) {
      setErro(err.message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-2 bg-graphite p-6">
        {resultado ? (
          <>
            <p className="eyebrow">AGENDA GERADA</p>
            <p className="mt-3 text-sm text-performance-green">
              {resultado.blocosGerados} blocos de estudo gerados ({resultado.horasSemanais}h/semana).
            </p>
            <ul className="mt-3 space-y-1 text-xs text-muted">
              {resultado.distribuicaoPorMateria.map((m) => (
                <li key={m.materiaId}>
                  {m.nome}: {m.horasAlocadas}h
                </li>
              ))}
            </ul>
            {resultado.horasFaltantes > 0 && (
              <p className="mt-3 rounded-lg bg-amber/10 p-3 text-xs text-amber">
                Faltaram {resultado.horasFaltantes}h para completar a meta — não havia horários livres suficientes na semana.
              </p>
            )}
            <button onClick={aoFechar} className="btn-primary mt-5 w-full">
              Fechar
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="eyebrow">GERAR AGENDA AUTOMÁTICA</p>
              <button onClick={aoFechar} className="text-sm text-muted hover:text-offwhite">
                ✕
              </button>
            </div>

            <div className="mt-4">
              <label className="text-sm font-medium text-offwhite">Quantas horas por semana você vai estudar?</label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={horasSemanais}
                  onChange={(e) => setHorasSemanais(Number(e.target.value))}
                  className="w-24 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite focus:outline-none"
                />
                <span className="text-sm text-muted">horas/semana</span>
                {config.faixaHoras && (
                  <span className="font-mono text-xs text-electric-cyan">
                    sugerido pro modelo {config.label}: {config.faixaHoras.min}
                    {config.faixaHoras.max ? `-${config.faixaHoras.max}` : '+'}h
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5">
              <label className="text-sm font-medium text-offwhite">
                Marque os horários que NUNCA podem virar estudo (refeição, translado, trabalho fixo...)
              </label>
              <p className="mt-1 text-xs text-muted">
                Clique pra bloquear/desbloquear. O resto, se já tiver algo marcado no Cronograma, pode ser sobrescrito pela
                agenda automática.
              </p>

              {carregando ? (
                <p className="mt-3 text-xs text-muted">Carregando sua agenda atual...</p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-lg border border-slate">
                  <table className="w-full border-collapse text-[10px]">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-10 bg-graphite p-1 text-muted"></th>
                        {DIAS.map((d) => (
                          <th key={d.valor} className="bg-graphite p-1 font-medium text-muted">
                            {d.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {HORAS_DO_DIA.map((hora) => (
                        <tr key={hora}>
                          <td className="sticky left-0 z-10 bg-graphite p-1 font-mono text-muted">{hora}</td>
                          {DIAS.map((d) => {
                            const bloqueado = estaBloqueado(d.valor, hora)
                            const ocupadoNaoProtegido = !bloqueado && temBlocoNaoProtegido(d.valor, hora)
                            return (
                              <td key={d.valor} className="p-0.5">
                                <button
                                  onClick={() => alternarBloqueio(d.valor, hora)}
                                  title={bloqueado ? 'Bloqueado — clique pra liberar' : 'Clique pra bloquear'}
                                  className={`h-5 w-full rounded transition ${
                                    bloqueado
                                      ? 'bg-amber/70'
                                      : ocupadoNaoProtegido
                                        ? 'bg-slate-2'
                                        : 'bg-slate/40 hover:bg-slate'
                                  }`}
                                />
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-slate-2 p-3 text-xs">
              <p className="text-muted">
                Horários bloqueados: <span className="text-offwhite">{slotsBloqueados}</span> · Livres para estudo:{' '}
                <span className="text-offwhite">{slotsLivres}</span>
              </p>
              {conflito && (
                <p className="mt-2 text-amber">
                  Os horários bloqueados não deixam espaço suficiente: faltam {horasFaltantes}h para completar as{' '}
                  {horasSemanais}h desejadas. A agenda será gerada só com o que couber ({slotsLivres}h), ou desbloqueie
                  mais horários.
                </p>
              )}
            </div>

            {erro && <p className="mt-3 text-xs text-danger">{erro}</p>}

            <button onClick={confirmar} disabled={gerando} className="btn-primary mt-5 w-full disabled:opacity-60">
              {gerando ? 'Gerando agenda...' : 'Confirmar e gerar agenda'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
