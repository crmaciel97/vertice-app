import { useEffect, useState } from 'react'
import { mockExamsApi } from '../../services/mockExamsApi.js'
import { simuladosIaApi } from '../../services/simuladosIaApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import CabecalhoPagina from '../../components/CabecalhoPagina.jsx'
import RankingSimulados from './RankingSimulados.jsx'
import NovoSimuladoForm from './NovoSimuladoForm.jsx'
import GraficoEvolucao from './GraficoEvolucao.jsx'
import SimuladoGerarForm from '../SimuladosNovo/SimuladoGerarForm.jsx'
import ExecutarSimulado from '../SimuladosNovo/ExecutarSimulado.jsx'
import ResultadoSimulado from '../SimuladosNovo/ResultadoSimulado.jsx'
import SemConcurso from '../../components/SemConcurso.jsx'

export default function Simulados() {
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId, carregando: carregandoConcursos } = useConcursos()
  const [simulados, setSimulados] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [simuladoEmExecucao, setSimuladoEmExecucao] = useState(null) // { simulado, questoes }
  const [resultadoFinal, setResultadoFinal] = useState(null)
  const [resultadoReaberto, setResultadoReaberto] = useState(false)
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(null) // id do simulado cujo detalhe está sendo buscado
  const [erroDetalhe, setErroDetalhe] = useState(null)

  useEffect(() => {
    if (!concursoSelecionadoId) {
      setCarregando(false)
      return
    }
    setCarregando(true)
    mockExamsApi.listar(concursoSelecionadoId).then((lista) => {
      setSimulados(lista)
      setCarregando(false)
    })
  }, [concursoSelecionadoId])

  function aoCriar(novo) {
    setSimulados((prev) => [...prev, novo])
  }

  async function remover(id) {
    await mockExamsApi.remover(id)
    setSimulados((prev) => prev.filter((s) => s.id !== id))
  }

  function aoFinalizarExecucao(resultado) {
    setSimuladoEmExecucao(null)
    setResultadoReaberto(false)
    setResultadoFinal(resultado)
    mockExamsApi.listar(concursoSelecionadoId).then(setSimulados)
  }

  // Ao clicar num simulado do histórico: busca o detalhe por questão (GET
  // /mock-exams/:id/detalhe) e monta o mesmo formato que ResultadoSimulado espera —
  // antes disso não existia, então o histórico só mostrava nota/data, nunca o que foi
  // respondido.
  async function abrirDetalhe(simulado) {
    setErroDetalhe(null)
    // Simulado registrado manualmente (nota digitada à mão, sem as questões no sistema):
    // não há o que rever questão a questão. Em vez de bater no endpoint e levar um 404
    // vermelho de "erro", explicamos com calma o que dá pra fazer.
    if (simulado.tipo === 'registro_externo') {
      setErroDetalhe(
        'Este simulado foi registrado manualmente (só a nota). Para rever questão a questão, com sua resposta e a resolução, gere um simulado pela IA aqui no Vértice.',
      )
      return
    }
    setCarregandoDetalhe(simulado.id)
    try {
      const { questoes } = await simuladosIaApi.obterDetalhe(simulado.id)
      const resultado = simulado.mock_results?.[0]
      setResultadoReaberto(true)
      setResultadoFinal({
        nota: resultado?.nota ?? 0,
        totalAcertos: resultado?.total_acertos ?? 0,
        totalQuestoes: resultado?.total_questoes ?? 0,
        questoes,
      })
    } catch (err) {
      setErroDetalhe(err.message)
    } finally {
      setCarregandoDetalhe(null)
    }
  }

  if (carregandoConcursos || carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  if (concursos.length === 0) {
    return <SemConcurso para="As questões e os simulados são montados a partir do concurso e do edital dele." />
  }

  if (resultadoFinal) {
    return <ResultadoSimulado resultado={resultadoFinal} reaberto={resultadoReaberto} aoFechar={() => setResultadoFinal(null)} />
  }

  if (simuladoEmExecucao) {
    return (
      <ExecutarSimulado
        simulado={simuladoEmExecucao.simulado}
        questoes={simuladoEmExecucao.questoes}
        correcao={simuladoEmExecucao.correcao}
        concursoId={concursoSelecionadoId}
        aoFinalizar={aoFinalizarExecucao}
      />
    )
  }

  const media =
    simulados.length > 0
      ? Math.round(simulados.reduce((s, sim) => s + (sim.mock_results?.[0]?.nota ?? 0), 0) / simulados.length)
      : 0

  return (
    <div className="mx-auto max-w-3xl">
      <CabecalhoPagina
        eyebrow="SIMULADOS"
        titulo="Treine com"
        destaque="provas reais"
        subtitulo="Monte simulados com questões de provas anteriores do seu concurso e de bancas similares — ou gere questões de treino por IA."
        acoes={
          <>
            <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
            {simulados.length > 0 && <NovoSimuladoForm concursoId={concursoSelecionadoId} aoCriar={aoCriar} />}
          </>
        }
      />

      <div className="mt-6">
        <SimuladoGerarForm concursoId={concursoSelecionadoId} aoGerar={setSimuladoEmExecucao} />
      </div>

      {simulados.length === 0 ? (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhum simulado registrado ainda"
            descricao="Monte uma sessão de questões no quadro acima. Fez um simulado fora do Vértice? Registre a nota aqui embaixo para ele entrar no seu desempenho."
            acao={<NovoSimuladoForm concursoId={concursoSelecionadoId} aoCriar={aoCriar} />}
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card border-slate-2">
              <p className="eyebrow">MÉDIA GERAL</p>
              <p className="mt-1 font-mono text-3xl font-bold text-performance-green">{media}%</p>
              <p className="mt-1 text-xs text-muted">{simulados.length} simulados registrados</p>
            </div>
            <GraficoEvolucao simulados={simulados} />
          </div>

          {erroDetalhe && (
            <p className="mt-4 rounded-lg border border-slate-2 bg-slate/30 px-3 py-2 text-xs text-muted">{erroDetalhe}</p>
          )}
          <p className="mt-4 text-xs text-muted">Clique num simulado para rever cada questão, sua resposta e a resolução.</p>

          <div className="mt-6 space-y-2">
            {simulados
              .slice()
              .reverse()
              .map((s) => (
                <div
                  key={s.id}
                  onClick={() => abrirDetalhe(s)}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-2 px-4 py-3 transition hover:border-electric-cyan/40"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium">{s.nome}</p>
                      {s.tipo === 'registro_externo' ? (
                        <span className="shrink-0 rounded-full border border-slate-2 px-2 py-0.5 font-mono text-[9px] text-muted">
                          manual
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full border border-electric-cyan/30 px-2 py-0.5 font-mono text-[9px] text-electric-cyan">
                          rever questões
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted">{new Date(`${s.data_realizado}T00:00:00`).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm text-offwhite">
                      {s.mock_results?.[0]?.total_acertos}/{s.mock_results?.[0]?.total_questoes} ·{' '}
                      <span className="text-performance-green">{s.mock_results?.[0]?.nota}%</span>
                    </span>
                    {carregandoDetalhe === s.id && <span className="text-xs text-muted">abrindo...</span>}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        remover(s.id)
                      }}
                      className="text-xs text-muted hover:text-danger"
                    >
                      remover
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </>
      )}

      {concursoSelecionadoId && (
        <div className="mt-8">
          <RankingSimulados targetExamId={concursoSelecionadoId} />
        </div>
      )}
    </div>
  )
}
