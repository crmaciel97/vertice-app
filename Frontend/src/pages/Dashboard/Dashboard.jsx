import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { syllabusApi } from '../../services/syllabusApi.js'
import { mockExamsApi } from '../../services/mockExamsApi.js'
import { examCalendarApi } from '../../services/examCalendarApi.js'
import { motorVerticeApi } from '../../services/motorVerticeApi.js'
import { questoesApi } from '../../services/questoesApi.js'
import { rewardsApi } from '../../services/rewardsApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { calcularProgressoEdital } from '../../utils/progresso.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import ErroCarregamento from '../../components/ErroCarregamento.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import CartaoKPI from '../../components/CartaoKPI.jsx'
import CardBancoDeHoras from './CardBancoDeHoras.jsx'
import CardProjecaoConclusao from './CardProjecaoConclusao.jsx'
import CardContagemQuestoes from './CardContagemQuestoes.jsx'

// Painel de visão geral: reúne cobertura do edital, Vértice Score (índice interno de
// organização do estudo — nunca "chance de aprovação"), projeção de conclusão do
// edital e média de simulados. O Vértice Score é sempre exibido com o botão que
// explica o cálculo (seção 8.12 do documento mestre).
export default function Dashboard() {
  const { concursos, concursoSelecionado, concursoSelecionadoId, setConcursoSelecionadoId, carregando: carregandoConcursos } =
    useConcursos()

  const [materias, setMaterias] = useState([])
  const [simulados, setSimulados] = useState([])
  const [proximaProva, setProximaProva] = useState(null)
  const [verticeScore, setVerticeScore] = useState(null)
  const [projecao, setProjecao] = useState(null)
  const [contagemQuestoes, setContagemQuestoes] = useState(null)
  const [saldoVPoints, setSaldoVPoints] = useState(null)
  const [mostrarCalculoScore, setMostrarCalculoScore] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)

  async function carregar() {
    if (!concursoSelecionadoId) {
      setCarregando(false)
      return
    }
    setCarregando(true)
    setErro(false)
    try {
      const [edital, listaSimulados, provas, score, proj, questoes, recompensas] = await Promise.all([
        syllabusApi.obterEdital(concursoSelecionadoId),
        mockExamsApi.listar(concursoSelecionadoId),
        examCalendarApi.listar(),
        motorVerticeApi.score(concursoSelecionadoId),
        motorVerticeApi.projecao(concursoSelecionadoId),
        questoesApi.contagem(),
        rewardsApi.listar(),
      ])
      setMaterias(edital.materias)
      setSimulados(listaSimulados)
      const futuras = provas
        .filter((p) => new Date(`${p.data_prova}T23:59:59`) >= new Date())
        .sort((a, b) => a.data_prova.localeCompare(b.data_prova))
      setProximaProva(futuras[0] ?? null)
      setVerticeScore(score)
      setProjecao(proj)
      setContagemQuestoes(questoes)
      setSaldoVPoints(recompensas.saldo)
    } catch {
      setErro(true)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concursoSelecionadoId])

  if (carregandoConcursos || carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  if (erro) {
    return <ErroCarregamento aoTentarNovamente={carregar} />
  }

  if (concursos.length === 0) {
    return (
      <EstadoVazio
        titulo="Nenhum concurso cadastrado ainda"
        descricao="Complete o onboarding ou cadastre um concurso-alvo para o Dashboard ganhar vida."
      />
    )
  }

  const progresso = calcularProgressoEdital(materias)
  const mediaSimulados =
    simulados.length > 0
      ? Math.round(simulados.reduce((s, sim) => s + (sim.mock_results?.[0]?.nota ?? 0), 0) / simulados.length)
      : null

  const diasAteProva = proximaProva
    ? Math.round((new Date(`${proximaProva.data_prova}T00:00:00`) - new Date(new Date().toDateString())) / 86400000)
    : null

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">DASHBOARD</p>
          <h1 className="mt-2 font-display text-3xl font-bold">{concursoSelecionado?.nome_concurso}</h1>
        </div>
        <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
      </div>

      <div className="mt-6">
        <CardBancoDeHoras />
      </div>

      {/* Vértice Score (índice de organização) e V-Points (gamificação de recompensas)
          são dois sistemas DIFERENTES — mostrados lado a lado aqui pra deixar isso claro,
          já que o nome parecido gera confusão. */}
      {verticeScore && (
        <div className="card mt-6 border-slate-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow">VÉRTICE SCORE</p>
              <p className="mt-1 font-mono text-4xl font-bold text-performance-green">{verticeScore.score}</p>
              <p className="mt-1 text-xs text-muted">Índice interno de organização do estudo — não é chance de aprovação.</p>
            </div>
            {saldoVPoints !== null && (
              <Link to="/recompensas" className="text-right transition hover:opacity-80">
                <p className="eyebrow justify-end flex">V-POINTS</p>
                <p className="mt-1 font-mono text-2xl font-bold text-electric-cyan">{saldoVPoints}</p>
                <p className="mt-0.5 text-[11px] text-muted">pontos de recompensa</p>
              </Link>
            )}
            <button onClick={() => setMostrarCalculoScore((v) => !v)} className="text-xs text-electric-cyan hover:underline">
              {mostrarCalculoScore ? 'Ocultar cálculo' : 'Como é calculado?'}
            </button>
          </div>

          {mostrarCalculoScore && (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate pt-4 sm:grid-cols-4">
              {Object.entries({
                Cobertura: verticeScore.componentes.cobertura,
                Domínio: verticeScore.componentes.dominio,
                Consistência: verticeScore.componentes.consistencia,
                Simulados: verticeScore.componentes.simulados,
              }).map(([label, valor]) => (
                <div key={label}>
                  <p className="font-mono text-lg font-bold text-offwhite">{Math.round(valor)}%</p>
                  <p className="text-[11px] text-muted">{label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CartaoKPI
          eyebrow="COBERTURA DO EDITAL"
          icone="documento"
          acento="verde"
          valor={materias.length > 0 ? `${progresso.percentual}%` : '—'}
          legenda={materias.length > 0 ? `${progresso.itensConsolidados}/${progresso.itensTotal} consolidados` : 'Edital vazio'}
        />
        <CartaoKPI
          eyebrow="MÉDIA EM SIMULADOS"
          icone="alvo"
          acento="ciano"
          valor={mediaSimulados !== null ? `${mediaSimulados}%` : '—'}
          legenda={simulados.length > 0 ? `${simulados.length} registrados` : 'Nenhum registrado'}
        />
        <CartaoKPI
          eyebrow="PRÓXIMA PROVA"
          icone="bandeira"
          acento="ambar"
          valor={diasAteProva !== null ? `${diasAteProva}d` : '—'}
          legenda={proximaProva?.nome_prova ?? 'Nenhuma cadastrada'}
        />
        <CardContagemQuestoes contagem={contagemQuestoes} />
      </div>

      <div className="mt-6">
        <CardProjecaoConclusao projecao={projecao} />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link to="/edital" className="card-hover">
          <p className="font-display font-semibold">Editar edital →</p>
          <p className="mt-1 text-sm text-muted">Adicione matérias e marque seu checklist de Teoria/Questões/Revisão.</p>
        </Link>
        <Link to="/simulados" className="card-hover">
          <p className="font-display font-semibold">Registrar simulado →</p>
          <p className="mt-1 text-sm text-muted">Lance o resultado do último simulado que você fez.</p>
        </Link>
        <Link to="/calendario-provas" className="card-hover">
          <p className="font-display font-semibold">Calendário de provas →</p>
          <p className="mt-1 text-sm text-muted">Acompanhe o checklist de inscrição da sua próxima prova.</p>
        </Link>
      </div>
    </div>
  )
}
