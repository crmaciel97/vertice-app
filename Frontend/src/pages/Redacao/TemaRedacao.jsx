import { useState } from 'react'
import { redacaoApi } from '../../services/redacaoApi.js'

// Gera um tema de redação novo via IA, adaptado ao órgão/cargo/banca do concurso e ao
// tipo de redação exigido (se o modelo já foi extraído do edital).
export default function TemaRedacao({ targetExamId, temaAtual, aoGerar }) {
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState(null)

  async function gerar() {
    setGerando(true)
    setErro(null)
    try {
      const tema = await redacaoApi.gerarTema(targetExamId)
      aoGerar(tema)
    } catch (err) {
      setErro(err.message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className="card border-slate-2">
      <div className="flex items-center justify-between">
        <p className="eyebrow">TEMA DA REDAÇÃO</p>
        <button onClick={gerar} disabled={gerando} className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-60">
          {gerando ? 'Gerando...' : temaAtual ? 'Gerar outro tema' : 'Gerar tema com IA'}
        </button>
      </div>

      {temaAtual ? (
        <div className="mt-3">
          <p className="font-display text-base font-semibold text-offwhite">{temaAtual.tema}</p>
          {temaAtual.coletanea && <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{temaAtual.coletanea}</p>}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">Gere um tema para começar a escrever sua redação.</p>
      )}

      {erro && <p className="mt-2 text-xs text-danger">{erro}</p>}
    </div>
  )
}
