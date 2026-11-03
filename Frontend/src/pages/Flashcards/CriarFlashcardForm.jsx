import { useState } from 'react'
import { flashcardsApi } from '../../services/flashcardsApi.js'

// Criação MANUAL de flashcard (frente/verso). Complementa a geração por IA: o aluno
// cria seus próprios cards de um macete, uma lei, uma data — entram no mesmo ciclo SM-2.
export default function CriarFlashcardForm({ targetExamId, aoCriar }) {
  const [frente, setFrente] = useState('')
  const [verso, setVerso] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  async function salvar(e) {
    e.preventDefault()
    if (!frente.trim() || !verso.trim()) return
    setErro('')
    setSalvando(true)
    try {
      const novo = await flashcardsApi.criar({ targetExamId, frente, verso })
      aoCriar(novo)
      setFrente('')
      setVerso('')
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="card border-slate-2">
      <p className="eyebrow">CRIAR FLASHCARD MANUAL</p>
      <div className="mt-3 space-y-2">
        <textarea
          value={frente}
          onChange={(e) => setFrente(e.target.value)}
          placeholder="Frente (pergunta / termo)"
          rows={2}
          className="w-full resize-none rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:border-performance-green/50 focus:outline-none"
        />
        <textarea
          value={verso}
          onChange={(e) => setVerso(e.target.value)}
          placeholder="Verso (resposta / definição)"
          rows={3}
          className="w-full resize-none rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:border-performance-green/50 focus:outline-none"
        />
      </div>
      {erro && <p className="mt-2 text-xs text-danger">{erro}</p>}
      <button type="submit" disabled={salvando} className="btn-primary mt-3 w-full disabled:opacity-60">
        {salvando ? 'Salvando...' : 'Adicionar flashcard'}
      </button>
    </form>
  )
}
