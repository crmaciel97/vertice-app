import { useEffect, useState } from 'react'
import { syllabusApi } from '../../services/syllabusApi.js'
import { editalApi } from '../../services/editalApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import { Simbolo } from '../../components/Logo.jsx'
import CardMateria from './CardMateria.jsx'
import UploadEditalButton from './UploadEditalButton.jsx'
import BarrasMetricasDisciplina from './BarrasMetricasDisciplina.jsx'

// Edital: cadastro manual OU upload de PDF com extração por IA (revisão humana
// obrigatória antes de salvar). Cobertura e domínio são calculados no Backend
// (services/metricasEdital.js) com as fórmulas exatas — nunca estimados no Frontend.
export default function Edital() {
  const { concursos, concursoSelecionado, concursoSelecionadoId, setConcursoSelecionadoId, carregando: carregandoConcursos } =
    useConcursos()

  const [syllabus, setSyllabus] = useState(null)
  const [materias, setMaterias] = useState([])
  const [metricas, setMetricas] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [novaMateria, setNovaMateria] = useState('')

  async function recarregar() {
    if (!concursoSelecionadoId) {
      setCarregando(false)
      return
    }
    setCarregando(true)
    try {
      const [edital, metricasCalculadas] = await Promise.all([
        syllabusApi.obterEdital(concursoSelecionadoId),
        editalApi.metricas(concursoSelecionadoId),
      ])
      setSyllabus(edital.syllabus)
      setMaterias(edital.materias)
      setMetricas(metricasCalculadas)
    } catch {
      // mantém o que já havia; o estado vazio/erro é tratado no render
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    recarregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concursoSelecionadoId])

  async function garantirSyllabus() {
    if (syllabus) return syllabus
    const novo = await syllabusApi.criarOuObterSyllabus(concursoSelecionadoId)
    setSyllabus(novo)
    return novo
  }

  async function adicionarMateria(e) {
    e.preventDefault()
    if (!novaMateria.trim()) return
    const s = await garantirSyllabus()
    await syllabusApi.criarMateria(s.id, novaMateria.trim())
    setNovaMateria('')
    recarregar()
  }

  function aoMudarMateria(materiaAtualizada) {
    setMaterias((prev) => prev.map((m) => (m.id === materiaAtualizada.id ? materiaAtualizada : m)))
    editalApi.metricas(concursoSelecionadoId).then(setMetricas)
  }

  async function removerMateria(id) {
    await syllabusApi.removerMateria(id)
    recarregar()
  }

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
        descricao="Cadastre um concurso-alvo no onboarding ou em Configurações para começar a montar o edital."
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">EDITAL</p>
          <h1 className="mt-2 font-display text-3xl font-bold">{concursoSelecionado?.nome_concurso}</h1>
        </div>
        <div className="flex items-center gap-3">
          <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
          <UploadEditalButton targetExamId={concursoSelecionadoId} />
        </div>
      </div>

      {metricas && materias.length > 0 && (
        <div className="card mt-6 border-slate-2">
          <p className="eyebrow">VISÃO GERAL</p>
          <BarrasMetricasDisciplina nome="Total do edital" cobertura={metricas.geral.cobertura} dominio={metricas.geral.dominio} />

          <div className="mt-5 space-y-4 border-t border-slate pt-4">
            {metricas.disciplinas.map((d) => (
              <BarrasMetricasDisciplina key={d.id} nome={d.nome} cobertura={d.cobertura} dominio={d.dominio} compacto />
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {materias.map((materia) => (
          <CardMateria key={materia.id} materia={materia} aoMudar={aoMudarMateria} aoRemoverMateria={removerMateria} />
        ))}
      </div>

      {materias.length === 0 && (
        <EstadoVazio
          titulo="Seu edital ainda está vazio"
          descricao="Faça upload do PDF do edital para a IA extrair as disciplinas automaticamente, ou adicione manualmente abaixo."
        />
      )}

      <form onSubmit={adicionarMateria} className="mt-6 flex gap-2">
        <input
          value={novaMateria}
          onChange={(e) => setNovaMateria(e.target.value)}
          placeholder="Nome da matéria (ex: Matemática, Física...)"
          className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-4 py-2.5 text-sm text-offwhite placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-performance-green/40"
        />
        <button type="submit" className="btn-primary px-5 text-sm">
          + Matéria
        </button>
      </form>
    </div>
  )
}
