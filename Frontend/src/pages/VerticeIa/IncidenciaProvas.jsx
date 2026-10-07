import { useState } from 'react'
import { verticeIaApi } from '../../services/verticeIaApi.js'
import { useConcursos } from '../../hooks/useConcursos.js'
import SeletorConcurso from '../../components/SeletorConcurso.jsx'

// Modo extra do Vértice IA: estima quais assuntos mais caem no concurso. Se o usuário
// subir PDFs de provas anteriores reais, eles viram fonte primária (RAG simples).
// Aviso fixo obrigatório: isso é estimativa do modelo, nunca dado oficial.
export default function IncidenciaProvas() {
  const { concursos, concursoSelecionadoId, setConcursoSelecionadoId } = useConcursos()
  const [disciplina, setDisciplina] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function consultar(e) {
    e.preventDefault()
    if (!disciplina.trim() || !concursoSelecionadoId) return

    setErro('')
    setEnviando(true)
    try {
      const resposta = await verticeIaApi.incidencia(concursoSelecionadoId, disciplina, arquivo)
      setResultado(resposta)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mt-6">
      <div className="rounded-lg border border-amber/30 bg-amber/5 px-4 py-3 text-xs text-amber">
        ⚠ Estimativa baseada em padrões conhecidos da banca, não é garantia de conteúdo de prova.
      </div>

      <form onSubmit={consultar} className="card mt-4 border-slate-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <SeletorConcurso concursos={concursos} valor={concursoSelecionadoId} aoMudar={setConcursoSelecionadoId} />
          <input
            value={disciplina}
            onChange={(e) => setDisciplina(e.target.value)}
            placeholder="Disciplina (ex: Direito Constitucional)"
            className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
          />
        </div>
        <div className="mt-3">
          <label className="text-xs text-muted">
            Opcional: anexar PDF de provas anteriores reais (usado como fonte primária)
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              className="mt-1 block text-xs"
            />
          </label>
        </div>
        <button type="submit" disabled={enviando} className="btn-primary mt-4 w-full disabled:opacity-60">
          {enviando ? 'Consultando...' : 'Estimar incidência'}
        </button>
        {erro && <p className="mt-2 text-sm text-danger">{erro}</p>}
      </form>

      {resultado && (
        <div className="card mt-4 border-slate-2">
          {resultado.baseadoEmProvasReais && (
            <p className="mb-3 font-mono text-[11px] text-performance-green">
              ✓ Baseado no PDF de provas anteriores que você anexou
            </p>
          )}
          <p className="whitespace-pre-wrap text-sm">{resultado.resposta}</p>
        </div>
      )}
    </div>
  )
}
