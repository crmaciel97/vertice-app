import { useEffect, useState } from 'react'
import { flashcardsApi } from '../../services/flashcardsApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import CabecalhoPagina from '../../components/CabecalhoPagina.jsx'
import GerarFlashcardsForm from './GerarFlashcardsForm.jsx'
import CriarFlashcardForm from './CriarFlashcardForm.jsx'
import CardRevisao from './CardRevisao.jsx'

// Gamificação de flashcards com IA: gera cartões por concurso/matéria, revisão ativa
// estilo Anki (vira o cartão, avalia 0-5) com repetição espaçada SM-2 de verdade —
// diferente da aba Revisões (que só agenda data sem conteúdo nenhum anexado).
export default function Flashcards() {
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId, carregando: carregandoConcursos } = useConcursos()
  const [dados, setDados] = useState(null)
  const [fila, setFila] = useState([])
  const [revisando, setRevisando] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [mostrarGerador, setMostrarGerador] = useState(false)
  const [mostrarManual, setMostrarManual] = useState(false)
  const [abertos, setAbertos] = useState(new Set())
  const [avisoProvasReais, setAvisoProvasReais] = useState(false)

  function alternarAberto(id) {
    setAbertos((prev) => {
      const novo = new Set(prev)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  useEffect(() => {
    if (!concursoSelecionadoId) {
      setCarregando(false)
      return
    }
    setCarregando(true)
    flashcardsApi.listar(concursoSelecionadoId).then((d) => {
      setDados(d)
      setCarregando(false)
    })
  }, [concursoSelecionadoId])

  function iniciarRevisao() {
    setFila(dados.paraRevisarHoje)
    setRevisando(true)
  }

  async function avaliar(id, desempenho) {
    await flashcardsApi.revisar(id, desempenho)
    setFila((prev) => prev.slice(1))
    setDados((d) => ({
      ...d,
      paraRevisarHoje: d.paraRevisarHoje.filter((f) => f.id !== id),
    }))
  }

  function aoCriarManual(novo) {
    setDados((d) => ({
      paraRevisarHoje: [...(d?.paraRevisarHoje ?? []), novo],
      todos: [novo, ...(d?.todos ?? [])],
    }))
    setMostrarManual(false)
  }

  function aoGerar({ flashcards: novos, baseadoEmProvasReais }) {
    setDados((d) => ({
      paraRevisarHoje: [...(d?.paraRevisarHoje ?? []), ...novos],
      todos: [...novos, ...(d?.todos ?? [])],
    }))
    setMostrarGerador(false)
    if (baseadoEmProvasReais) {
      setAvisoProvasReais(true)
      setTimeout(() => setAvisoProvasReais(false), 6000)
    }
  }

  async function remover(id) {
    await flashcardsApi.remover(id)
    setDados((d) => ({
      paraRevisarHoje: d.paraRevisarHoje.filter((f) => f.id !== id),
      todos: d.todos.filter((f) => f.id !== id),
    }))
  }

  if (carregandoConcursos || carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  if (concursos.length === 0) {
    return <EstadoVazio titulo="Nenhum concurso cadastrado" descricao="Cadastre um concurso-alvo para gerar flashcards." />
  }

  if (revisando) {
    const atual = fila[0]
    return (
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <p className="eyebrow">REVISANDO · {fila.length} restante(s)</p>
          <button onClick={() => setRevisando(false)} className="text-xs text-muted hover:text-offwhite">
            Sair da revisão
          </button>
        </div>

        <div className="mt-6">
          {atual ? (
            <CardRevisao flashcard={atual} aoAvaliar={avaliar} />
          ) : (
            <div className="card border-performance-green/30 bg-performance-green/5 py-10 text-center">
              <p className="font-display text-lg font-semibold text-performance-green">Revisão concluída! 🎉</p>
              <button onClick={() => setRevisando(false)} className="btn-primary mt-4">
                Voltar
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <CabecalhoPagina
        eyebrow="FLASHCARDS"
        titulo="Revisão ativa"
        destaque="com IA"
        subtitulo="Repetição espaçada (SM-2): cada card volta no momento certo para fixar de verdade."
        acoes={<SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />}
      />

      {dados?.paraRevisarHoje.length > 0 && (
        <div className="card mt-6 border-performance-green/30 bg-performance-green/5">
          <p className="eyebrow">PARA REVISAR HOJE</p>
          <p className="mt-1 font-mono text-3xl font-bold text-performance-green">{dados.paraRevisarHoje.length}</p>
          <button onClick={iniciarRevisao} className="btn-primary mt-3 w-full">
            Começar revisão
          </button>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {mostrarGerador ? (
          <GerarFlashcardsForm targetExamId={concursoSelecionadoId} aoGerar={aoGerar} />
        ) : mostrarManual ? (
          <CriarFlashcardForm targetExamId={concursoSelecionadoId} aoCriar={aoCriarManual} />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMostrarGerador(true)} className="btn-secondary">
              ✨ Gerar com IA
            </button>
            <button onClick={() => setMostrarManual(true)} className="btn-secondary">
              + Criar manual
            </button>
          </div>
        )}
        {(mostrarGerador || mostrarManual) && (
          <button
            onClick={() => {
              setMostrarGerador(false)
              setMostrarManual(false)
            }}
            className="w-full text-xs text-muted hover:text-offwhite"
          >
            cancelar
          </button>
        )}
      </div>

      {avisoProvasReais && (
        <div className="card mt-4 border-electric-cyan/30 bg-electric-cyan/5">
          <p className="text-sm text-electric-cyan">
            Flashcards gerados com base no estilo real das provas anexadas, não só no conhecimento genérico sobre a banca.
          </p>
        </div>
      )}

      {dados?.todos.length > 0 ? (
        <div className="mt-6">
          <p className="eyebrow mb-3">TODOS OS FLASHCARDS ({dados.todos.length})</p>
          <div className="space-y-2">
            {dados.todos.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-2 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <button onClick={() => alternarAberto(f.id)} className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm text-offwhite">{f.frente}</p>
                    <p className="text-xs text-muted">
                      {f.syllabus_subjects?.nome ?? 'Sem matéria'} · próxima revisão {new Date(`${f.proxima_revisao}T00:00:00`).toLocaleDateString('pt-BR')}
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-3">
                    <button onClick={() => alternarAberto(f.id)} className="text-xs text-electric-cyan hover:underline">
                      {abertos.has(f.id) ? 'ocultar' : 'ver resposta'}
                    </button>
                    <button onClick={() => remover(f.id)} className="text-xs text-muted hover:text-danger">
                      remover
                    </button>
                  </div>
                </div>
                {abertos.has(f.id) && (
                  <p className="mt-3 border-t border-slate-2 pt-3 text-sm text-performance-green">{f.verso}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        !mostrarGerador && (
          <div className="mt-6">
            <EstadoVazio
              titulo="Nenhum flashcard ainda"
              descricao="Gere seus primeiros flashcards com IA para começar a revisar de forma ativa."
            />
          </div>
        )
      )}
    </div>
  )
}
