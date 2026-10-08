import { useEffect, useState } from 'react'
import { bizusApi } from '../../services/bizusApi.js'
import { syllabusApi } from '../../services/syllabusApi.js'

// Sugestão de Bizus por IA (pedido do usuário): a IA propõe mnemônicos/fórmulas/macetes
// conhecidos para os assuntos do edital, o aluno decide o que vale guardar — mesmo
// padrão de seleção de matérias usado em GerarFlashcardsForm, pra manter consistência.
export default function SugerirBizusForm({ targetExamId, aoSugerir }) {
  const [materias, setMaterias] = useState([])
  const [selecionadas, setSelecionadas] = useState([])
  const [quantidade, setQuantidade] = useState(8)
  const [sugerindo, setSugerindo] = useState(false)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    if (!targetExamId) return
    syllabusApi.obterEdital(targetExamId).then(({ materias }) => setMaterias(materias ?? []))
  }, [targetExamId])

  function alternar(id) {
    setSelecionadas((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function sugerir() {
    setErro(null)
    setSugerindo(true)
    try {
      const novos = await bizusApi.sugerir({
        targetExamId,
        disciplinaIds: selecionadas.length > 0 ? selecionadas : undefined,
        quantidade,
      })
      aoSugerir(novos)
    } catch (err) {
      setErro(err.message)
    } finally {
      setSugerindo(false)
    }
  }

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">SUGERIR BIZUS COM IA</p>
      <p className="mt-1 text-xs text-muted">
        A IA propõe mnemônicos, fórmulas e macetes conhecidos para os assuntos escolhidos — você decide o que vale guardar.
      </p>

      {materias.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Cadastre matérias no Edital deste concurso antes de pedir sugestões.</p>
      ) : (
        <>
          <p className="mt-3 text-xs text-muted">Escolha as matérias (ou deixe sem marcar nenhuma para usar todas):</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {materias.map((m) => (
              <button
                key={m.id}
                onClick={() => alternar(m.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  selecionadas.includes(m.id) ? 'border-performance-green bg-performance-green/10 text-performance-green' : 'border-slate-2 text-muted'
                }`}
              >
                {m.nome}
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <label className="text-xs text-muted">Quantidade:</label>
            <input
              type="number"
              min={1}
              max={20}
              value={quantidade}
              onChange={(e) => setQuantidade(Number(e.target.value))}
              className="w-20 rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-sm text-offwhite"
            />
          </div>

          {erro && <p className="mt-3 text-xs text-danger">{erro}</p>}

          <button onClick={sugerir} disabled={sugerindo} className="btn-primary mt-4 w-full disabled:opacity-60">
            {sugerindo ? 'Pensando...' : `Sugerir ${quantidade} bizus`}
          </button>
        </>
      )}
    </div>
  )
}
