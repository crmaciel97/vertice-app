import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../services/supabaseClient.js'
import { motorVerticeApi } from '../../services/motorVerticeApi.js'
import { examCalendarApi } from '../../services/examCalendarApi.js'
import { modelosEstudoApi } from '../../services/modelosEstudoApi.js'
import { questoesApi } from '../../services/questoesApi.js'
import { mockExamsApi } from '../../services/mockExamsApi.js'
import { studySessionsApi } from '../../services/studySessionsApi.js'
import { reviewsApi } from '../../services/reviewsApi.js'
import { flashcardsApi } from '../../services/flashcardsApi.js'
import { errorNotebookApi } from '../../services/errorNotebookApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import TourBoasVindas from '../../components/TourBoasVindas.jsx'

function inicioDoDiaISO() {
  return new Date(new Date().toDateString()).toISOString()
}

function inicioDaSemanaISO() {
  const hoje = new Date()
  const d = new Date(hoje)
  d.setDate(hoje.getDate() - hoje.getDay())
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const MINUTOS_SUGERIDOS_POR_TIPO_ITEM = 50

// Tela "Hoje" — a decisão de produto mais importante do Vértice (seção 8.1): o usuário
// abre o app, vê o que fazer agora, aperta um botão e começa. A lista é gerada pelo
// Motor Vértice (peso no edital, tempo sem revisar, proximidade da prova, desempenho,
// dificuldade, revisões atrasadas) — nunca uma caixa-preta: cada card explica o motivo.
export default function Hoje() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [concurso, setConcurso] = useState(null)
  const [priorizacao, setPriorizacao] = useState([])
  const [proximaProva, setProximaProva] = useState(null)
  const [tarefasAtrasadas, setTarefasAtrasadas] = useState([])
  const [metaEstudo, setMetaEstudo] = useState(null)
  const [questoesHoje, setQuestoesHoje] = useState(null)
  const [simuladosSemana, setSimuladosSemana] = useState(0)
  const [sequencia, setSequencia] = useState(null)
  const [pendencias, setPendencias] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    async function buscar() {
      const { data: concursoAtivo } = await supabase
        .from('target_exams')
        .select('*')
        .eq('ativo', true)
        .order('criado_em', { ascending: true })
        .limit(1)
        .maybeSingle()

      setConcurso(concursoAtivo)

      if (concursoAtivo) {
        const lista = await motorVerticeApi.priorizacao(concursoAtivo.id, 4)
        setPriorizacao(lista)
      }

      const provas = await examCalendarApi.listar()
      const futuras = provas
        .filter((p) => new Date(`${p.data_prova}T23:59:59`) >= new Date())
        .sort((a, b) => a.data_prova.localeCompare(b.data_prova))
      setProximaProva(futuras[0] ?? null)

      // Avisos de prazo: tarefas do checklist de provas que já venceram e não foram
      // concluídas (ex.: prazo de inscrição ou pagamento passou). Aparecem no topo do
      // "Hoje" pra o aluno não perder data importante.
      const hojeStr = new Date().toDateString()
      const atrasadas = []
      for (const p of provas) {
        for (const item of p.exam_calendar_checklist_items ?? []) {
          if (item.prazo && !item.concluido && new Date(`${item.prazo}T00:00:00`) < new Date(hojeStr)) {
            atrasadas.push({ prova: p.nome_prova, descricao: item.descricao, prazo: item.prazo })
          }
        }
      }
      setTarefasAtrasadas(atrasadas)

      // Sequência de dias estudando (streak) — motivação no topo da tela.
      studySessionsApi.sequencia().then(setSequencia).catch(() => {})

      // Pendências do dia: revisões, flashcards e erros a superar — para o "Hoje" ser
      // o centro de comando do dia, sem o aluno precisar caçar em cada aba.
      Promise.all([
        reviewsApi.listar().catch(() => null),
        concursoAtivo ? flashcardsApi.listar(concursoAtivo.id).catch(() => null) : Promise.resolve(null),
        errorNotebookApi.listar().catch(() => null),
      ]).then(([revisoes, flashcards, erros]) => {
        setPendencias({
          revisoes: revisoes ? (revisoes.hoje?.length ?? 0) + (revisoes.atrasadas?.length ?? 0) : 0,
          flashcards: flashcards?.paraRevisarHoje?.length ?? 0,
          erros: Array.isArray(erros) ? erros.filter((e) => (e.status ?? 'pendente') !== 'dominado').length : 0,
        })
      })

      const modelo = await modelosEstudoApi.obterAtual()
      if (modelo.configuracao.automatico) {
        setMetaEstudo(modelo.configuracao)

        const [contagemHoje, simulados] = await Promise.all([
          questoesApi.contagem(inicioDoDiaISO()),
          concursoAtivo ? mockExamsApi.listar(concursoAtivo.id) : Promise.resolve([]),
        ])
        setQuestoesHoje(contagemHoje.geral.total)

        const inicioSemana = inicioDaSemanaISO()
        setSimuladosSemana(simulados.filter((s) => s.criado_em >= inicioSemana).length)
      }

      setCarregando(false)
    }
    buscar()
  }, [])

  function iniciarSessao(candidato) {
    const params = new URLSearchParams({
      itemId: candidato.item.id,
      assunto: candidato.item.assunto,
      materia: candidato.materia.nome,
    })
    navigate(`/estudar?${params.toString()}`)
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  if (!concurso) {
    return (
      <EstadoVazio
        titulo="Nenhum concurso-alvo cadastrado"
        descricao="Complete o onboarding para o Motor Vértice começar a montar sua lista de prioridades."
      />
    )
  }

  const [proximaSessao, ...resto] = priorizacao

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">HOJE</p>
          <h1 className="mt-2 font-display text-3xl font-bold">
            Olá, {profile?.nome_completo?.split(' ')[0] ?? 'concurseiro'}.
          </h1>
        </div>
        {sequencia && sequencia.atual > 0 && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
              sequencia.estudouHoje
                ? 'border-performance-green/40 bg-performance-green/5'
                : 'border-amber/40 bg-amber/5'
            }`}
            title={`Recorde: ${sequencia.recorde} dias`}
          >
            <span className="text-xl">🔥</span>
            <div className="leading-tight">
              <p className={`font-mono text-lg font-bold ${sequencia.estudouHoje ? 'text-performance-green' : 'text-amber'}`}>
                {sequencia.atual}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-wide text-muted">
                {sequencia.atual === 1 ? 'dia' : 'dias'} seguidos
              </p>
            </div>
          </div>
        )}
      </div>
      {sequencia && sequencia.atual > 0 && !sequencia.estudouHoje && (
        <p className="mt-2 text-xs text-amber">🔥 Estude hoje para não perder sua sequência de {sequencia.atual} dias!</p>
      )}

      {tarefasAtrasadas.length > 0 && (
        <Link
          to="/calendario-provas"
          className="mt-4 block rounded-xl border border-danger/40 bg-danger/5 p-3 transition hover:bg-danger/10"
        >
          <p className="font-mono text-[11px] font-semibold text-danger">
            ⚠ {tarefasAtrasadas.length} {tarefasAtrasadas.length === 1 ? 'tarefa de prova atrasada' : 'tarefas de prova atrasadas'}
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-offwhite">
            {tarefasAtrasadas.slice(0, 3).map((t, i) => (
              <li key={i}>
                <span className="text-muted">{t.prova}:</span> {t.descricao} (venceu{' '}
                {new Date(`${t.prazo}T00:00:00`).toLocaleDateString('pt-BR')})
              </li>
            ))}
            {tarefasAtrasadas.length > 3 && <li className="text-muted">e mais {tarefasAtrasadas.length - 3}…</li>}
          </ul>
        </Link>
      )}

      {proximaSessao ? (
        <div className="card mt-6 border-performance-green/40 bg-performance-green/5">
          <p className="eyebrow">PRÓXIMA SESSÃO</p>
          <h2 className="mt-2 font-display text-2xl font-bold">{proximaSessao.item.assunto}</h2>
          <p className="mt-1 text-sm text-muted">
            {proximaSessao.materia.nome} · ~{MINUTOS_SUGERIDOS_POR_TIPO_ITEM} min sugeridos
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {proximaSessao.motivos.map((motivo) => (
              <span key={motivo} className="rounded-full bg-obsidian/60 px-2.5 py-1 font-mono text-[11px] text-electric-cyan">
                {motivo}
              </span>
            ))}
          </div>

          <button onClick={() => iniciarSessao(proximaSessao)} className="btn-primary mt-5 w-full">
            COMEÇAR
          </button>
        </div>
      ) : (
        <div className="card mt-6 border-slate-2 text-center">
          <p className="text-sm text-muted">
            Nenhum assunto pendente encontrado. Cadastre seu edital em{' '}
            <Link to="/edital" className="text-electric-cyan hover:underline">
              Edital
            </Link>{' '}
            para o Motor Vértice começar a priorizar.
          </p>
        </div>
      )}

      {/* Pendências do dia — centro de comando: revisões, flashcards e erros. */}
      {pendencias && (pendencias.revisoes > 0 || pendencias.flashcards > 0 || pendencias.erros > 0) && (
        <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          <Link
            to="/revisoes"
            className={`rounded-xl border p-3 text-center transition hover:-translate-y-0.5 ${
              pendencias.revisoes > 0 ? 'border-amber/40 bg-amber/5' : 'border-slate-2'
            }`}
          >
            <p className={`font-mono text-2xl font-bold ${pendencias.revisoes > 0 ? 'text-amber' : 'text-muted'}`}>
              {pendencias.revisoes}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">revisões hoje</p>
          </Link>
          <Link
            to="/flashcards"
            className={`rounded-xl border p-3 text-center transition hover:-translate-y-0.5 ${
              pendencias.flashcards > 0 ? 'border-electric-cyan/40 bg-electric-cyan/5' : 'border-slate-2'
            }`}
          >
            <p className={`font-mono text-2xl font-bold ${pendencias.flashcards > 0 ? 'text-electric-cyan' : 'text-muted'}`}>
              {pendencias.flashcards}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">flashcards</p>
          </Link>
          <Link
            to="/caderno-erros"
            className={`rounded-xl border p-3 text-center transition hover:-translate-y-0.5 ${
              pendencias.erros > 0 ? 'border-danger/40 bg-danger/5' : 'border-slate-2'
            }`}
          >
            <p className={`font-mono text-2xl font-bold ${pendencias.erros > 0 ? 'text-danger' : 'text-muted'}`}>
              {pendencias.erros}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">erros a superar</p>
          </Link>
        </div>
      )}

      {resto.length > 0 && (
        <div className="mt-6">
          <p className="eyebrow">DEPOIS DISSO</p>
          <div className="mt-3 space-y-2">
            {resto.map((c) => (
              <button
                key={c.item.id}
                onClick={() => iniciarSessao(c)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-2 px-4 py-3 text-left transition hover:border-performance-green/40 hover:bg-slate/30"
              >
                <div>
                  <p className="text-sm font-medium">{c.item.assunto}</p>
                  <p className="text-xs text-muted">{c.materia.nome}</p>
                </div>
                <span className="font-mono text-xs text-muted">score {c.score}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {proximaProva && (
        <div className="card mt-6 border-slate-2">
          <p className="eyebrow">PRÓXIMA PROVA</p>
          <p className="mt-1 font-display font-semibold">{proximaProva.nome_prova}</p>
          <p className="font-mono text-xs text-amber">
            {Math.round((new Date(`${proximaProva.data_prova}T00:00:00`) - new Date(new Date().toDateString())) / 86400000)} dias
            restantes
          </p>
        </div>
      )}

      {metaEstudo && (
        <div className="card mt-6 border-slate-2">
          <p className="eyebrow">META DE HOJE · {metaEstudo.label.toUpperCase()}</p>

          <div className="mt-3 space-y-3">
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-offwhite">Questões hoje</span>
                <span className="font-mono text-muted">
                  {questoesHoje ?? 0}/{metaEstudo.questoesPorDiaSugerido}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate">
                <div
                  className={`h-full transition-all ${(questoesHoje ?? 0) >= metaEstudo.questoesPorDiaSugerido ? 'bg-performance-green' : 'bg-amber'}`}
                  style={{ width: `${Math.min(100, Math.round(((questoesHoje ?? 0) / metaEstudo.questoesPorDiaSugerido) * 100))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-offwhite">Simulados essa semana</span>
                <span className="font-mono text-muted">
                  {simuladosSemana}/{Math.ceil(metaEstudo.simuladosPorSemana)}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate">
                <div
                  className={`h-full transition-all ${simuladosSemana >= metaEstudo.simuladosPorSemana ? 'bg-performance-green' : 'bg-amber'}`}
                  style={{ width: `${Math.min(100, Math.round((simuladosSemana / Math.ceil(metaEstudo.simuladosPorSemana)) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          {(questoesHoje ?? 0) < metaEstudo.questoesPorDiaSugerido && (
            <p className="mt-3 text-xs text-amber">
              Faltam {metaEstudo.questoesPorDiaSugerido - (questoesHoje ?? 0)} questões pra bater a meta de hoje.
            </p>
          )}

          <Link to="/cronograma" className="mt-3 inline-block text-xs text-electric-cyan hover:underline">
            Ajustar modelo de estudo →
          </Link>
        </div>
      )}

      <Link to="/dashboard" className="mt-6 block text-center text-sm text-electric-cyan hover:underline">
        Ver painel completo →
      </Link>

      <TourBoasVindas />
    </div>
  )
}
