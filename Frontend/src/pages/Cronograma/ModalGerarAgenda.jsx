import { useEffect, useState } from 'react'
import { modelosEstudoApi } from '../../services/modelosEstudoApi.js'
import { cronogramaApi } from '../../services/cronogramaApi.js'
import Portal from '../../components/Portal.jsx'

const DIAS = [
  { valor: 1, label: 'Seg' },
  { valor: 2, label: 'Ter' },
  { valor: 3, label: 'Qua' },
  { valor: 4, label: 'Qui' },
  { valor: 5, label: 'Sex' },
  { valor: 6, label: 'Sáb' },
  { valor: 0, label: 'Dom' },
]

const OPCOES_HORA = Array.from({ length: 19 }, (_, i) => `${String(i + 5).padStart(2, '0')}:00`) // 05h-23h

function gerarHorasDoDia(inicio, fim) {
  const h1 = Number((inicio ?? '06:00').slice(0, 2))
  const h2 = Number((fim ?? '23:00').slice(0, 2))
  const horas = []
  for (let h = h1; h <= h2; h++) horas.push(`${String(h).padStart(2, '0')}:00`)
  return horas
}

// Fluxo em 2 etapas, como um coach faria antes de montar o plano: primeiro pergunta o
// essencial (quantas horas/semana, a que horas o aluno de fato estuda no dia, se
// sábado/domingo entram), só então mostra a grade pra marcar horários intocáveis — e
// avisa em tempo real se o espaço livre não comporta a meta de horas escolhida.
export default function ModalGerarAgenda({ targetExamId, config, perfil, aoFechar, aoConcluir }) {
  const [etapa, setEtapa] = useState('perguntas')
  const [horasSemanais, setHorasSemanais] = useState(config.faixaHoras?.min ?? 10)
  const [horaInicioEstudo, setHoraInicioEstudo] = useState((perfil?.hora_inicio_estudo ?? '06:00').slice(0, 5))
  const [horaFimEstudo, setHoraFimEstudo] = useState((perfil?.hora_fim_estudo ?? '23:00').slice(0, 5))
  const [incluirFimDeSemana, setIncluirFimDeSemana] = useState(perfil?.incluir_fim_de_semana ?? true)
  // Horário diferente no fim de semana (opcional). Começa ligado se o perfil já tiver
  // uma janela de FDS salva; senão fica desligado e o FDS usa a mesma janela da semana.
  const [horarioFdsDiferente, setHorarioFdsDiferente] = useState(!!(perfil?.hora_inicio_estudo_fds || perfil?.hora_fim_estudo_fds))
  const [horaInicioFds, setHoraInicioFds] = useState((perfil?.hora_inicio_estudo_fds ?? '08:00').slice(0, 5))
  const [horaFimFds, setHoraFimFds] = useState((perfil?.hora_fim_estudo_fds ?? '20:00').slice(0, 5))
  // Prazo que o aluno quer para fechar o edital + análise de viabilidade (aviso do coach).
  const [prazoMeses, setPrazoMeses] = useState(6)
  const [viabilidade, setViabilidade] = useState(null)
  const [analisando, setAnalisando] = useState(false)
  const [blocos, setBlocos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState(null)
  const [resultado, setResultado] = useState(null)

  const horasDoDia = gerarHorasDoDia(horaInicioEstudo, horaFimEstudo)
  const usaJanelaFds = incluirFimDeSemana && horarioFdsDiferente
  const horasFimDeSemana = usaJanelaFds ? gerarHorasDoDia(horaInicioFds, horaFimFds) : horasDoDia
  const diasConsiderados = incluirFimDeSemana ? DIAS : DIAS.filter((d) => d.valor !== 0 && d.valor !== 6)
  // União das faixas de hora pra montar as linhas da grade; cada célula só aparece se a
  // hora cabe na janela daquele tipo de dia (útil x fim de semana).
  const linhasHora = Array.from(new Set([...horasDoDia, ...horasFimDeSemana])).sort()
  const ehFds = (dia) => dia === 0 || dia === 6
  const horaValidaNoDia = (dia, hora) => (ehFds(dia) ? horasFimDeSemana : horasDoDia).includes(hora)

  useEffect(() => {
    cronogramaApi.listar().then((lista) => {
      setBlocos(lista)
      setCarregando(false)
    })
  }, [])

  // Analisa viabilidade sempre que horas/semana ou prazo mudam (com um pequeno debounce
  // pra não disparar a cada tecla). Mostra o aviso do coach: dá tempo? qual plano seria
  // melhor? quantas horas/semana seriam necessárias?
  useEffect(() => {
    if (etapa !== 'perguntas' || !targetExamId || !horasSemanais || !prazoMeses) return
    setAnalisando(true)
    const t = setTimeout(() => {
      modelosEstudoApi
        .analisarViabilidade(targetExamId, horasSemanais, prazoMeses, config.label ?? null)
        .then(setViabilidade)
        .catch(() => setViabilidade(null))
        .finally(() => setAnalisando(false))
    }, 500)
    return () => clearTimeout(t)
  }, [etapa, targetExamId, horasSemanais, prazoMeses, config.label])

  async function confirmarPerguntas() {
    await modelosEstudoApi.definirPreferenciasHorario({
      horaInicioEstudo,
      horaFimEstudo,
      incluirFimDeSemana,
      // só envia janela de FDS quando o aluno optou por horário diferente E inclui o FDS;
      // caso contrário manda null pra limpar e o gerador reusa a janela de dia útil.
      horaInicioEstudoFds: incluirFimDeSemana && horarioFdsDiferente ? horaInicioFds : null,
      horaFimEstudoFds: incluirFimDeSemana && horarioFdsDiferente ? horaFimFds : null,
    })
    setEtapa('bloqueios')
  }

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
  // Conta só as células válidas (hora dentro da janela daquele tipo de dia).
  const totalSlots = diasConsiderados.reduce(
    (soma, d) => soma + linhasHora.filter((hora) => horaValidaNoDia(d.valor, hora)).length,
    0,
  )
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
    <Portal>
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
        ) : etapa === 'perguntas' ? (
          <>
            <div className="flex items-center justify-between">
              <p className="eyebrow">ANTES DE MONTAR SEU PLANO</p>
              <button onClick={aoFechar} className="text-sm text-muted hover:text-offwhite">
                ✕
              </button>
            </div>
            <p className="mt-2 text-sm text-muted">
              Pra montar um plano que você realmente vai seguir, preciso entender sua rotina — como faria um orientador
              antes de fechar seu cronograma.
            </p>

            <div className="mt-5">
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
              <label className="text-sm font-medium text-offwhite">Em quanto tempo você quer fechar todo o edital?</label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={prazoMeses}
                  onChange={(e) => setPrazoMeses(Number(e.target.value))}
                  className="w-24 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite focus:outline-none"
                />
                <span className="text-sm text-muted">meses</span>
              </div>

              {/* Aviso do coach: dá tempo nesse ritmo? qual plano seria melhor? */}
              {analisando && <p className="mt-2 text-xs text-muted">Analisando se dá tempo...</p>}
              {!analisando && viabilidade && !viabilidade.semEdital && !viabilidade.dadosInsuficientes && (
                viabilidade.viavel ? (
                  <div className="mt-3 rounded-lg border border-performance-green/30 bg-performance-green/5 px-3 py-2.5 text-xs text-performance-green">
                    ✓ No ritmo de <span className="font-semibold">{viabilidade.horasSemana}h/semana</span>, dá para cobrir o edital
                    em cerca de <span className="font-semibold">{viabilidade.semanasNecessarias} semanas</span> — dentro dos{' '}
                    {viabilidade.prazoMeses} meses que você quer.
                    {viabilidade.modeloCorretoParaHoras &&
                      config.label &&
                      viabilidade.modeloEscolhido &&
                      viabilidade.modeloCorretoParaHoras.toLowerCase() !== (viabilidade.modeloEscolhido || '').toLowerCase() && (
                        <span className="mt-1 block text-muted">
                          Obs.: {viabilidade.horasSemana}h/semana encaixa melhor no modelo{' '}
                          <span className="text-electric-cyan">{viabilidade.modeloCorretoParaHoras}</span>.
                        </span>
                      )}
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg border border-amber/40 bg-amber/10 px-3 py-2.5 text-xs text-amber">
                    Nesse ritmo de <span className="font-semibold">{viabilidade.horasSemana}h/semana</span>, fechar o edital
                    levaria ~<span className="font-semibold">{viabilidade.semanasNecessarias} semanas</span>, mais que os{' '}
                    {viabilidade.prazoMeses} meses ({viabilidade.semanasDisponiveis} semanas) que você quer.
                    <span className="mt-1 block">
                      Para dar tempo, você precisaria de cerca de{' '}
                      <span className="font-semibold">{viabilidade.horasSemanaNecessarias}h/semana</span> (~
                      {viabilidade.horasPorDiaNecessarias}h/dia) — o que corresponde ao modelo{' '}
                      <span className="font-semibold text-offwhite">{viabilidade.modeloRecomendadoLabel}</span>. Ou, se mantiver
                      essas horas, considere um prazo um pouco maior.
                    </span>
                  </div>
                )
              )}
            </div>

            <div className="mt-5">
              <label className="text-sm font-medium text-offwhite">A que horas você costuma começar e terminar de estudar?</label>
              <p className="mt-1 text-xs text-muted">
                Nunca vou te sugerir estudo fora dessa janela — de nada serve um plano com blocos de madrugada que você
                nunca vai cumprir.
              </p>
              <div className="mt-2 flex items-center gap-3">
                <select
                  value={horaInicioEstudo}
                  onChange={(e) => setHoraInicioEstudo(e.target.value)}
                  className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
                >
                  {OPCOES_HORA.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                <span className="text-sm text-muted">até</span>
                <select
                  value={horaFimEstudo}
                  onChange={(e) => setHoraFimEstudo(e.target.value)}
                  className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
                >
                  {OPCOES_HORA.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5">
              <label className="text-sm font-medium text-offwhite">Você vai incluir fins de semana no plano de estudos?</label>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => setIncluirFimDeSemana(true)}
                  className={`rounded-lg border px-4 py-2 text-sm transition ${
                    incluirFimDeSemana ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
                  }`}
                >
                  Sim, sábado e domingo também
                </button>
                <button
                  onClick={() => setIncluirFimDeSemana(false)}
                  className={`rounded-lg border px-4 py-2 text-sm transition ${
                    !incluirFimDeSemana ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
                  }`}
                >
                  Não, só dias úteis
                </button>
              </div>
            </div>

            {incluirFimDeSemana && (
              <div className="mt-5 rounded-lg border border-slate-2 p-3">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={horarioFdsDiferente}
                    onChange={(e) => setHorarioFdsDiferente(e.target.checked)}
                    className="h-4 w-4 rounded accent-performance-green"
                  />
                  <span className="text-sm font-medium text-offwhite">No fim de semana meu horário é diferente</span>
                </label>
                {horarioFdsDiferente && (
                  <div className="mt-3 flex items-center gap-3">
                    <span className="text-xs text-muted">Sáb/Dom das</span>
                    <select
                      value={horaInicioFds}
                      onChange={(e) => setHoraInicioFds(e.target.value)}
                      className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
                    >
                      {OPCOES_HORA.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    <span className="text-sm text-muted">até</span>
                    <select
                      value={horaFimFds}
                      onChange={(e) => setHoraFimFds(e.target.value)}
                      className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
                    >
                      {OPCOES_HORA.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {erro && <p className="mt-3 text-xs text-danger">{erro}</p>}

            <button onClick={confirmarPerguntas} className="btn-primary mt-6 w-full">
              Continuar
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
              <label className="text-sm font-medium text-offwhite">
                Marque os horários que NUNCA podem virar estudo (refeição, translado, trabalho fixo...)
              </label>
              <p className="mt-1 text-xs text-muted">
                Clique para bloquear/desbloquear. O resto, se já tiver algo marcado no Cronograma, pode ser sobrescrito pela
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
                        {diasConsiderados.map((d) => (
                          <th key={d.valor} className="bg-graphite p-1 font-medium text-muted">
                            {d.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {linhasHora.map((hora) => (
                        <tr key={hora}>
                          <td className="sticky left-0 z-10 bg-graphite p-1 font-mono text-muted">{hora}</td>
                          {diasConsiderados.map((d) => {
                            // Fora da janela daquele tipo de dia: célula inerte (o aluno não
                            // estuda nesse horário naquele dia), mostrada esmaecida.
                            if (!horaValidaNoDia(d.valor, hora)) {
                              return <td key={d.valor} className="p-0.5"><div className="h-5 w-full rounded bg-obsidian/40" /></td>
                            }
                            const bloqueado = estaBloqueado(d.valor, hora)
                            const ocupadoNaoProtegido = !bloqueado && temBlocoNaoProtegido(d.valor, hora)
                            return (
                              <td key={d.valor} className="p-0.5">
                                <button
                                  onClick={() => alternarBloqueio(d.valor, hora)}
                                  title={bloqueado ? 'Bloqueado — clique para liberar' : 'Clique para bloquear'}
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

            <div className="mt-5 flex gap-3">
              <button onClick={() => setEtapa('perguntas')} className="text-sm text-muted hover:text-offwhite">
                ← Voltar
              </button>
              <button onClick={confirmar} disabled={gerando} className="btn-primary flex-1 disabled:opacity-60">
                {gerando ? 'Gerando agenda...' : 'Confirmar e gerar agenda'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
    </Portal>
  )
}
