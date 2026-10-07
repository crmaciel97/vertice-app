import { useRef, useState } from 'react'
import { redacaoApi } from '../../services/redacaoApi.js'

// Modelo de correção extraído do PDF do edital (tipo de redação, limite de linhas,
// critérios de avaliação da banca) — extraído uma vez por concurso e reutilizado em
// toda redação enviada. Sem modelo, a avaliação cai nos critérios padrão de concurso.
export default function ModeloRedacaoCard({ targetExamId, modelo, aoExtrair }) {
  const inputRef = useRef(null)
  const [extraindo, setExtraindo] = useState(false)
  const [erro, setErro] = useState(null)

  async function aoSelecionarArquivo(e) {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    setExtraindo(true)
    setErro(null)
    try {
      const novoModelo = await redacaoApi.extrairModelo(targetExamId, arquivo)
      aoExtrair(novoModelo)
    } catch (err) {
      setErro(err.message)
    } finally {
      setExtraindo(false)
      e.target.value = ''
    }
  }

  if (modelo) {
    return (
      <div className="card border-slate-2">
        <div className="flex items-center justify-between">
          <p className="eyebrow">MODELO DE CORREÇÃO DESTE CONCURSO</p>
          <button onClick={() => inputRef.current?.click()} disabled={extraindo} className="text-xs text-electric-cyan hover:underline disabled:opacity-60">
            {extraindo ? 'Extraindo...' : 'Reextrair do edital'}
          </button>
        </div>
        <p className="mt-2 text-sm text-offwhite">
          Tipo: <span className="font-medium">{modelo.tipo_redacao}</span>
          {modelo.limite_linhas && ` · até ${modelo.limite_linhas} linhas`}
          {modelo.limite_palavras && ` · até ${modelo.limite_palavras} palavras`}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(modelo.criterios ?? []).map((c) => (
            <span key={c.nome} className="rounded-full bg-slate-2 px-2.5 py-1 font-mono text-[10px] text-muted">
              {c.nome} ({c.peso}%)
            </span>
          ))}
        </div>
        <input ref={inputRef} type="file" accept="application/pdf" onChange={aoSelecionarArquivo} className="hidden" />
        {erro && <p className="mt-2 text-xs text-danger">{erro}</p>}
      </div>
    )
  }

  return (
    <div className="card border-dashed border-slate-2 text-center">
      <p className="text-sm text-offwhite">Nenhum modelo de correção extraído ainda para este concurso.</p>
      <p className="mt-1 text-xs text-muted">
        Envie o PDF do edital para a IA identificar o tipo de redação exigido e os critérios de correção da banca — sem isso, a
        avaliação usa critérios padrão de concurso público.
      </p>
      <button onClick={() => inputRef.current?.click()} disabled={extraindo} className="btn-secondary mt-3 disabled:opacity-60">
        {extraindo ? 'Extraindo...' : 'Enviar PDF do edital'}
      </button>
      <input ref={inputRef} type="file" accept="application/pdf" onChange={aoSelecionarArquivo} className="hidden" />
      {erro && <p className="mt-2 text-xs text-danger">{erro}</p>}
    </div>
  )
}
