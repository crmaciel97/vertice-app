import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { syllabusApi } from '../../services/syllabusApi.js'
import { mockExamsApi } from '../../services/mockExamsApi.js'
import { examCalendarApi } from '../../services/examCalendarApi.js'
import { motorVerticeApi } from '../../services/motorVerticeApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { calcularProgressoEdital } from '../../utils/progresso.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import CardBancoDeHoras from './CardBancoDeHoras.jsx'

function CardMetrica({ eyebrow, valor, legenda, cor = 'text-offwhite' }) {
  return (
    <div className="card border-slate-2">
      <p className="eyebrow">{eyebrow}</p>
      <p className={`mt-2 font-mono text-3xl font-bold ${cor}`}>{valor}</p>
      {legenda && <p className="mt-1 text-xs text-muted">{legenda}</p>}
    </div>
  )
}

function formatarData(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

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
  const [mostrarCalculoScore, setMostrarCalculoScore] = useState(false)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!concursoSelecionadoId) {
      setCarregando(false)
      return
    }
    setCarregando(true)
    Promise.all([
      syllabusApi.obterEdital(concursoSelecionadoId),
      mockExamsApi.listar(concursoSelecionadoId),
      examCalendarApi.listar(),
      motorVerticeApi.score(concursoSelecionadoId),
      motorVerticeApi.projecao(concursoSelecionadoId),
    ]).then(([edital, listaSimulados, provas, score, proj]) => {
      setMaterias(edital.materias)
      setSimulados(listaSimulados)
      const futuras = provas
        .filter((p) => new Date(`${p.data_prova}T23:59:59`) >= new Date())
        .sort((a, b) => a.data_prova.localeCompare(b.data_prova))
      setProximaProva(futuras[0] ?? null)
      setVerticeScore(score)
      setProjecao(proj)
      setCarregando(false)
    })
  }, [concursoSelecionadoId])

  if (carregandoConcursos || carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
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

      {/* Vértice Score — índice interno de organização, nunca "chance de aprovação" */}
      {verticeScore && (
        <div className="card mt-6 border-slate-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow">VÉRTICE SCORE</p>
              <p className="mt-1 font-mono text-4xl font-bold text-performance-green">{verticeScore.score}</p>
              <p className="mt-1 text-xs text-muted">Índice interno de organização do estudo — não é chance de aprovação.</p>
            </div>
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
        <CardMetrica
          eyebrow="COBERTURA DO EDITAL"
          valor={materias.length > 0 ? `${progresso.percentual}%` : '—'}
          legenda={materias.length > 0 ? `${progresso.itensConsolidados}/${progresso.itensTotal} consolidados` : 'Edital vazio'}
          cor="text-performance-green"
        />
        <CardMetrica
          eyebrow="MÉDIA EM SIMULADOS"
          valor={mediaSimulados !== null ? `${mediaSimulados}%` : '—'}
          legenda={simulados.length > 0 ? `${simulados.length} registrados` : 'Nenhum registrado'}
          cor="text-electric-cyan"
        />
        <CardMetrica
          eyebrow="PRÓXIMA PROVA"
          valor={diasAteProva !== null ? `${diasAteProva}d` : '—'}
          legenda={proximaProva?.nome_prova ?? 'Nenhuma cadastrada'}
          cor="text-amber"
        />
        <CardMetrica eyebrow="MATÉRIAS NO EDITAL" valor={materias.length} legenda="assuntos priorizados pelo Motor Vértice" />
      </div>

      {/* Projeção de conclusão do edital — nunca falsa precisão (seção 8.5) */}
      {projecao && (
        <div className="card mt-6 border-slate-2">
          <p className="eyebrow">PROJEÇÃO DE CONCLUSÃO DO EDITAL</p>
          {projecao.editalVazio && (
            <p className="mt-2 text-sm text-muted">
              Cadastre matérias e assuntos no Edital para o Vértice começar a projetar sua data de conclusão.
            </p>
          )}
          {projecao.concluido && <p className="mt-2 text-performance-green">Edital 100% consolidado. 🎉</p>}
          {projecao.semDadosSuficientes && (
            <p className="mt-2 text-sm text-muted">
              Ainda sem dados suficientes — consolide alguns assuntos nas próximas semanas para o Vértice estimar sua data.
            </p>
          )}
          {projecao.dataMin && (
            <p className="mt-2 text-sm">
              No seu ritmo atual, o edital termina entre{' '}
              <span className="font-mono text-offwhite">{formatarData(projecao.dataMin)}</span> e{' '}
              <span className="font-mono text-offwhite">{formatarData(projecao.dataMax)}</span>.
            </p>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link to="/edital" className="card border-slate-2 transition hover:border-slate-2">
          <p className="font-display font-semibold">Editar edital →</p>
          <p className="mt-1 text-sm text-muted">Adicione matérias e marque seu checklist de Teoria/Questões/Revisão.</p>
        </Link>
        <Link to="/simulados" className="card border-slate-2 transition hover:border-slate-2">
          <p className="font-display font-semibold">Registrar simulado →</p>
          <p className="mt-1 text-sm text-muted">Lance o resultado do último simulado que você fez.</p>
        </Link>
        <Link to="/calendario-provas" className="card border-slate-2 transition hover:border-slate-2">
          <p className="font-display font-semibold">Calendário de provas →</p>
          <p className="mt-1 text-sm text-muted">Acompanhe o checklist de inscrição da sua próxima prova.</p>
        </Link>
      </div>
    </div>
  )
}
