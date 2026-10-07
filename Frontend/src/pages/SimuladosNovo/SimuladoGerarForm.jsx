import { useEffect, useState } from 'react'
import { simuladosIaApi } from '../../services/simuladosIaApi.js'
import { syllabusApi } from '../../services/syllabusApi.js'

const DIFICULDADES = [
  { valor: 'facil', label: 'Fácil' },
  { valor: 'medio', label: 'Médio' },
  { valor: 'dificil', label: 'Difícil' },
]

// Dois modos (item 4 do prompt de correção): "por dificuldade" (assuntos das
// disciplinas escolhidas) ou "só conteúdo já estudado" (filtra assuntos com status !=
// nao_iniciado). Ambos chamam POST /mock-exams/gerar no Backend.
export default function SimuladoGerarForm({ concursoId, aoGerar }) {
  const [modo, setModo] = useState('dificuldade')
  const [dificuldade, setDificuldade] = useState('medio')
  const [quantidade, setQuantidade] = useState(10)
  const [materias, setMaterias] = useState([])
  const [disciplinaIds, setDisciplinaIds] = useState([])
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!concursoId) return
    syllabusApi.obterEdital(concursoId).then(({ materias }) => setMaterias(materias))
  }, [concursoId])

  function alternarDisciplina(id) {
    setDisciplinaIds((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]))
  }

  async function gerar(e) {
    e.preventDefault()
    setErro('')
    setGerando(true)
    try {
      const resultado = await simuladosIaApi.gerar({
        targetExamId: concursoId,
        modo,
        quantidade: Number(quantidade),
        dificuldade,
        disciplinaIds: disciplinaIds.length > 0 ? disciplinaIds : undefined,
      })
      aoGerar(resultado)
    } catch (err) {
      setErro(err.message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <form onSubmit={gerar} className="card border-slate-2">
      <p className="eyebrow">GERAR SIMULADO COM IA</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setModo('dificuldade')}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            modo === 'dificuldade' ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
          }`}
        >
          Por dificuldade
        </button>
        <button
          type="button"
          onClick={() => setModo('conteudo_estudado')}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            modo === 'conteudo_estudado' ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
          }`}
        >
          Só conteúdo estudado
        </button>
      </div>

      {materias.length > 0 && (
        <div className="mt-4">
          <span className="mb-1.5 block text-xs text-muted">
            Disciplinas (deixe todas desmarcadas para incluir o edital inteiro)
          </span>
          <div className="flex flex-wrap gap-2">
            {materias.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => alternarDisciplina(m.id)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  disciplinaIds.includes(m.id)
                    ? 'border-electric-cyan bg-electric-cyan/10 text-electric-cyan'
                    : 'border-slate-2 text-muted'
                }`}
              >
                {m.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {modo === 'dificuldade' && (
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">Nível</span>
            <select
              value={dificuldade}
              onChange={(e) => setDificuldade(e.target.value)}
              className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
            >
              {DIFICULDADES.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-xs text-muted">Quantidade de questões</span>
          <input
            type="number"
            min="5"
            max="50"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
          />
        </label>
      </div>

      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}

      <button type="submit" disabled={gerando} className="btn-primary mt-4 w-full disabled:opacity-60">
        {gerando ? 'Gerando questões com IA...' : `Gerar simulado (${quantidade} créditos)`}
      </button>
    </form>
  )
}
