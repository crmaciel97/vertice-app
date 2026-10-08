import { useEffect, useState } from 'react'
import { flashcardsApi } from '../../services/flashcardsApi.js'
import { syllabusApi } from '../../services/syllabusApi.js'

// Gamificação de flashcards com IA (pedido do usuário): escolhe o concurso (já vem
// selecionado do seletor global) e quais matérias do edital, a IA gera cartões de
// frente/verso cobrindo os assuntos cadastrados.
export default function GerarFlashcardsForm({ targetExamId, aoGerar }) {
  const [materias, setMaterias] = useState([])
  const [selecionadas, setSelecionadas] = useState([])
  const [quantidade, setQuantidade] = useState(10)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState(null)
  const [arquivo, setArquivo] = useState(null)

  useEffect(() => {
    if (!targetExamId) return
    syllabusApi.obterEdital(targetExamId).then(({ materias }) => setMaterias(materias ?? []))
  }, [targetExamId])

  function alternar(id) {
    setSelecionadas((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function gerar() {
    setErro(null)
    setGerando(true)
    try {
      const resultado = await flashcardsApi.gerar({
        targetExamId,
        disciplinaIds: selecionadas.length > 0 ? selecionadas : undefined,
        quantidade,
        arquivoProvasAnteriores: arquivo,
      })
      aoGerar(resultado)
    } catch (err) {
      setErro(err.message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">GERAR FLASHCARDS COM IA</p>

      {materias.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Cadastre matérias no Edital deste concurso antes de gerar flashcards.</p>
      ) : (
        <>
          <p className="mt-2 text-xs text-muted">Escolha as matérias (ou deixe sem marcar nenhuma para usar todas):</p>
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
              max={30}
              value={quantidade}
              onChange={(e) => setQuantidade(Number(e.target.value))}
              className="w-20 rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-sm text-offwhite"
            />
          </div>

          <div className="mt-4">
            <label className="text-xs text-muted">
              Prova anterior em PDF (opcional) — a IA usa o estilo real de cobrança da banca em vez de só o nome dela:
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              className="mt-2 block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border file:border-slate-2 file:bg-obsidian file:px-3 file:py-1.5 file:text-xs file:text-offwhite"
            />
            {arquivo && <p className="mt-1 text-xs text-performance-green">{arquivo.name} anexado</p>}
          </div>

          {erro && <p className="mt-3 text-xs text-danger">{erro}</p>}

          <button onClick={gerar} disabled={gerando} className="btn-primary mt-4 w-full disabled:opacity-60">
            {gerando ? 'Gerando...' : `Gerar ${quantidade} flashcards`}
          </button>
        </>
      )}
    </div>
  )
}
