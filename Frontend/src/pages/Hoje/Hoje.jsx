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
import EstadoVazio from '../../components/EstadoVazio.jsx'
import ErroCarregamento from '../../components/ErroCarregamento.jsx'
import Icone from '../../components/Icone.jsx'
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
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    async function buscar() {
      setErro(false)
      setCarregando(true)
      try {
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
      } catch {
        setErro(true)
      } finally {
        setCarregando(false)
      }
    }
    buscar()
  }, [tentativa])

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
      <div className="mx-auto max-w-2xl space-y-4" role="status" aria-label="Carregando o dia">
        <div className="esqueleto h-10 w-48" />
        <div className="esqueleto h-48" />
        <div className="grid grid-cols-3 gap-3">
          <div className="esqueleto h-20" />
          <div className="esqueleto h-20" />
          <div className="esqueleto h-20" />
        </div>
      </div>
    )
  }

  if (erro) return <ErroCarregamento aoTentarNovamente={() => setTentativa((t) => t + 1)} />

  if (!concurso) {
    return (
      <EstadoVazio
        icone={<Icone nome="alvo" className="h-6 w-6" />}
        titulo="Cadastre o concurso que você vai prestar"
        descricao="Com o concurso e o edital cadastrados, esta tela passa a mostrar o que estudar a cada dia."
        acao={
          <Link to="/concursos" className="btn-primary">
            Cadastrar concurso
          </Link>
        }
      />
    )
  }

  const [proximaSessao, ...resto] = priorizacao
  const dataHoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const metaQuestoes = metaEstudo?.questoesPorDiaSugerido ?? 0
  const feitasHoje = questoesHoje ?? 0
  const metaCumprida = metaQuestoes > 0 && feitasHoje >= metaQuestoes
  const diasAteProva = proximaProva
    ? Math.round((new Date(`${proximaProva.data_prova}T00:00:00`) - new Date(new Date().toDateString())) / 86400000)
    : null

  const PENDENCIAS = [
    { chave: 'revisoes', rotulo: 'revisões para hoje', vazio: 'revisões em dia', para: '/revisoes', cor: 'text-amber' },
    { chave: 'flashcards', rotulo: 'flashcards para hoje', vazio: 'flashcards em dia', para: '/flashcards', cor: 'text-electric-cyan' },
    { chave: 'erros', rotulo: 'erros a superar', vazio: 'nenhum erro pendente', para: '/caderno-erros', cor: 'text-danger' },
  ]

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{dataHoje}</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Olá, {profile?.nome_completo?.split(' ')[0] ?? 'concurseiro'}.
          </h1>
        </div>
        {sequencia && sequencia.atual > 0 && (
          <div className="text-right" title={`Recorde: ${sequencia.recorde} dias`}>
            <p className="num font-display text-2xl font-bold leading-none">
              {sequencia.atual}
              <span className="ml-1 text-sm font-medium text-muted">{sequencia.atual === 1 ? 'dia seguido' : 'dias seguidos'}</span>
            </p>
            <p className={`mt-1 text-xs ${sequencia.estudouHoje ? 'text-performance-green' : 'text-amber'}`}>
              {sequencia.estudouHoje ? 'Você já estudou hoje.' : 'Estude hoje para manter a sequência.'}
            </p>
          </div>
        )}
      </header>

      {tarefasAtrasadas.length > 0 && (
        <Link
          to="/calendario-provas"
          className="mt-5 flex gap-3 rounded-xl border border-danger/40 bg-danger/5 p-4 transition-colors hover:bg-danger/10"
        >
          <Icone nome="alerta" className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div>
            <p className="text-sm font-semibold text-danger">
              {tarefasAtrasadas.length} {tarefasAtrasadas.length === 1 ? 'prazo de prova venceu' : 'prazos de prova venceram'}
            </p>
            <ul className="mt-1 space-y-0.5 text-sm text-offwhite">
              {tarefasAtrasadas.slice(0, 3).map((t, i) => (
                <li key={i}>
                  <span className="text-muted">{t.prova}:</span> {t.descricao} (venceu em{' '}
                  {new Date(`${t.prazo}T00:00:00`).toLocaleDateString('pt-BR')})
                </li>
              ))}
              {tarefasAtrasadas.length > 3 && <li className="text-muted">e mais {tarefasAtrasadas.length - 3}</li>}
            </ul>
          </div>
        </Link>
      )}

      {/* 1. Estude agora */}
      {proximaSessao ? (
        <section aria-labelledby="estude-agora" className="mt-6 rounded-2xl border border-performance-green/40 bg-graphite p-6">
          <p id="estude-agora" className="eyebrow">Estude agora</p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">{proximaSessao.item.assunto}</h2>
          <p className="mt-1 text-sm text-muted">
            {proximaSessao.materia.nome} · cerca de <span className="num">{MINUTOS_SUGERIDOS_POR_TIPO_ITEM}</span> min
          </p>
          <p className="mt-4 text-xs text-muted">Por que agora:</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {proximaSessao.motivos.map((motivo) => (
              <li key={motivo} className="rounded-md bg-obsidian px-2.5 py-1 text-xs text-electric-cyan">
                {motivo}
              </li>
            ))}
          </ul>
          <button onClick={() => iniciarSessao(proximaSessao)} className="btn-primary mt-5 w-full">
            <Icone nome="play" className="h-5 w-5" />
            Começar sessão
          </button>
        </section>
      ) : (
        <div className="mt-6">
          <EstadoVazio
            icone={<Icone nome="documento" className="h-6 w-6" />}
            titulo="Falta o edital para montar seu dia"
            descricao="Envie o PDF do edital ou cadastre as matérias. O Vértice usa o peso de cada uma para escolher o que estudar primeiro."
            acao={
              <Link to="/edital" className="btn-primary">
                Ir para o edital
              </Link>
            }
          />
        </div>
      )}

      {/* 2. Pendências do dia */}
      {pendencias && (
        <section aria-label="Pendências de hoje" className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {PENDENCIAS.map((p) => {
            const n = pendencias[p.chave]
            return (
              <Link
                key={p.chave}
                to={p.para}
                className="rounded-xl border border-slate bg-graphite p-3 transition-colors hover:border-slate-2 sm:p-4"
              >
                <p className={`num font-display text-2xl font-bold ${n > 0 ? p.cor : 'text-muted'}`}>{n}</p>
                <p className="mt-0.5 text-xs leading-snug text-muted">{n > 0 ? p.rotulo : p.vazio}</p>
              </Link>
            )
          })}
        </section>
      )}

      {/* 3. Meta do dia */}
      {metaEstudo && (
        <section aria-labelledby="meta-hoje" className="card mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <p id="meta-hoje" className="eyebrow text-muted">
              Meta de hoje · {metaEstudo.label}
            </p>
            {metaCumprida && (
              <p className="animate-fade-up flex items-center gap-1 text-xs font-semibold text-performance-green">
                <Icone nome="check" className="h-4 w-4" />
                Cumprida
              </p>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex justify-between text-sm">
                <span>Questões hoje</span>
                <span className="num text-muted">
                  <span className="font-semibold text-offwhite">{feitasHoje}</span>/{metaQuestoes}
                </span>
              </div>
              <div
                className="barra-progresso mt-1.5"
                role="progressbar"
                aria-label="Questões hoje"
                aria-valuemin={0}
                aria-valuemax={metaQuestoes}
                aria-valuenow={feitasHoje}
              >
                <span style={{ width: `${Math.min(100, metaQuestoes ? (feitasHoje / metaQuestoes) * 100 : 0)}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm">
                <span>Simulados na semana</span>
                <span className="num text-muted">
                  <span className="font-semibold text-offwhite">{simuladosSemana}</span>/{Math.ceil(metaEstudo.simuladosPorSemana)}
                </span>
              </div>
              <div
                className="barra-progresso mt-1.5"
                role="progressbar"
                aria-label="Simulados na semana"
                aria-valuemin={0}
                aria-valuemax={Math.ceil(metaEstudo.simuladosPorSemana)}
                aria-valuenow={simuladosSemana}
              >
                <span
                  style={{ width: `${Math.min(100, (simuladosSemana / Math.ceil(metaEstudo.simuladosPorSemana)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {!metaCumprida && metaQuestoes > 0 && (
            <p className="mt-4 text-sm text-muted">
              Faltam <span className="num text-offwhite">{metaQuestoes - feitasHoje}</span> questões.{' '}
              <Link to="/simulados" className="text-offwhite underline underline-offset-2">
                Resolver questões
              </Link>
            </p>
          )}
          <Link to="/cronograma" className="mt-3 inline-block text-xs text-muted hover:text-offwhite">
            Ajustar modelo de estudo
          </Link>
        </section>
      )}

      {/* 4. Depois disso */}
      {resto.length > 0 && (
        <section aria-labelledby="depois" className="mt-8">
          <p id="depois" className="eyebrow text-muted">
            Depois disso
          </p>
          <ul className="mt-3 divide-y divide-slate rounded-xl border border-slate">
            {resto.map((c) => (
              <li key={c.item.id}>
                <button
                  onClick={() => iniciarSessao(c)}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-graphite"
                >
                  <span>
                    <span className="block text-sm font-medium">{c.item.assunto}</span>
                    <span className="block text-xs text-muted">{c.materia.nome}</span>
                  </span>
                  <Icone nome="seta" className="h-4 w-4 shrink-0 text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {proximaProva && (
        <Link to="/calendario-provas" className="card-hover mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow text-muted">Próxima prova</p>
            <p className="mt-1 font-display font-semibold">{proximaProva.nome_prova}</p>
            <p className="text-xs text-muted">{new Date(`${proximaProva.data_prova}T00:00:00`).toLocaleDateString('pt-BR')}</p>
          </div>
          <p className="num text-right font-display text-3xl font-bold">
            {diasAteProva}
            <span className="block text-xs font-medium text-muted">{diasAteProva === 1 ? 'dia' : 'dias'}</span>
          </p>
        </Link>
      )}

      <Link to="/dashboard" className="mt-8 block text-center text-sm text-muted hover:text-offwhite">
        Ver painel completo
      </Link>

      <TourBoasVindas />
    </div>
  )
}
