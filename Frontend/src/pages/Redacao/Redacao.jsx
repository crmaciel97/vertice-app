import { useEffect, useState } from 'react'
import { redacaoApi } from '../../services/redacaoApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import ModeloRedacaoCard from './ModeloRedacaoCard.jsx'
import TemaRedacao from './TemaRedacao.jsx'
import EnviarRedacaoForm from './EnviarRedacaoForm.jsx'
import AvaliacaoRedacao from './AvaliacaoRedacao.jsx'
import ListaRedacoes from './ListaRedacoes.jsx'
import EvolucaoRedacao from './EvolucaoRedacao.jsx'

// Aba de Redação: IA gera o tema, o aluno escreve (texto direto ou upload de
// PDF/Word/imagem) e a IA avalia seguindo o modelo de correção extraído do edital
// daquele concurso específico (tipo de redação, limite de linhas, critérios da banca).
export default function Redacao() {
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId, carregando: carregandoConcursos } = useConcursos()
  const [modelo, setModelo] = useState(null)
  const [temaAtual, setTemaAtual] = useState(null)
  const [redacoes, setRedacoes] = useState([])
  const [redacaoSelecionada, setRedacaoSelecionada] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!concursoSelecionadoId) {
      setCarregando(false)
      return
    }
    setCarregando(true)
    setRedacaoSelecionada(null)
    Promise.all([
      redacaoApi.obterModelo(concursoSelecionadoId),
      redacaoApi.listarTemas(concursoSelecionadoId),
      redacaoApi.listar(concursoSelecionadoId),
    ]).then(([m, temas, lista]) => {
      setModelo(m)
      setTemaAtual(temas[0] ?? null)
      setRedacoes(lista)
      setCarregando(false)
    })
  }, [concursoSelecionadoId])

  async function remover(id) {
    await redacaoApi.remover(id)
    setRedacoes((prev) => prev.filter((r) => r.id !== id))
    if (redacaoSelecionada?.id === id) setRedacaoSelecionada(null)
  }

  function aoAvaliar(resultado) {
    setRedacoes((prev) => [resultado, ...prev])
    setRedacaoSelecionada(resultado)
  }

  if (carregandoConcursos || carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  if (concursos.length === 0) {
    return <EstadoVazio titulo="Nenhum concurso cadastrado" descricao="Cadastre um concurso-alvo para praticar redação." />
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">REDAÇÃO</p>
          <h1 className="mt-2 font-display text-3xl font-bold">Pratique e receba correção da IA</h1>
        </div>
        <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
      </div>

      <div className="mt-6 space-y-4">
        <ModeloRedacaoCard targetExamId={concursoSelecionadoId} modelo={modelo} aoExtrair={setModelo} />

        {redacaoSelecionada ? (
          <AvaliacaoRedacao redacao={redacaoSelecionada} aoFechar={() => setRedacaoSelecionada(null)} />
        ) : (
          <>
            <TemaRedacao targetExamId={concursoSelecionadoId} temaAtual={temaAtual} aoGerar={setTemaAtual} />
            <EnviarRedacaoForm targetExamId={concursoSelecionadoId} essayPromptId={temaAtual?.id} aoAvaliar={aoAvaliar} />
          </>
        )}

        <EvolucaoRedacao redacoes={redacoes} />

        <ListaRedacoes redacoes={redacoes} aoSelecionar={setRedacaoSelecionada} aoRemover={remover} />
      </div>
    </div>
  )
}
