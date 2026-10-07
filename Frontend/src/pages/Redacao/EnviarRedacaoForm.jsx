import { useState } from 'react'
import { redacaoApi } from '../../services/redacaoApi.js'

const MODOS = [
  { valor: 'texto', label: 'Escrever aqui' },
  { valor: 'arquivo', label: 'Enviar arquivo (PDF, Word, foto)' },
]

// Envia a redação pro backend — texto digitado direto ou arquivo (PDF/Word/imagem,
// esta última via OCR do GPT-4o Vision) — e recebe a avaliação já pronta na resposta.
export default function EnviarRedacaoForm({ targetExamId, essayPromptId, aoAvaliar }) {
  const [modo, setModo] = useState('texto')
  const [texto, setTexto] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setErro(null)
    try {
      const resultado = await redacaoApi.enviar({
        targetExamId,
        essayPromptId,
        textoDireto: modo === 'texto' ? texto : undefined,
        arquivo: modo === 'arquivo' ? arquivo : undefined,
      })
      aoAvaliar(resultado)
      setTexto('')
      setArquivo(null)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const podeEnviar = modo === 'texto' ? texto.trim().length >= 50 : !!arquivo

  return (
    <form onSubmit={enviar} className="card border-slate-2">
      <p className="eyebrow">SUA REDAÇÃO</p>

      <div className="mt-3 flex gap-1 rounded-lg border border-slate-2 p-1">
        {MODOS.map((m) => (
          <button
            key={m.valor}
            type="button"
            onClick={() => setModo(m.valor)}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs transition ${
              modo === m.valor ? 'bg-performance-green/10 text-performance-green' : 'text-muted hover:text-offwhite'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {modo === 'texto' ? (
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={14}
          placeholder="Escreva sua redação aqui..."
          className="mt-3 w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:outline-none"
        />
      ) : (
        <div className="mt-3">
          <input
            type="file"
            accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg"
            onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-slate-2 file:px-3 file:py-2 file:text-xs file:text-offwhite"
          />
          <p className="mt-1 text-xs text-muted">PDF, Word (.docx) ou foto (PNG/JPG) da redação manuscrita.</p>
        </div>
      )}

      {erro && <p className="mt-2 text-xs text-danger">{erro}</p>}

      <button type="submit" disabled={!podeEnviar || enviando} className="btn-primary mt-4 w-full disabled:opacity-60">
        {enviando ? 'Avaliando... (pode levar até 1 minuto)' : 'Enviar para avaliação'}
      </button>
    </form>
  )
}
