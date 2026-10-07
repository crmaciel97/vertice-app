import { useState } from 'react'
import { syllabusApi } from '../../services/syllabusApi.js'
import { calcularProgressoMateria } from '../../utils/progresso.js'
import LinhaItemEdital from './LinhaItemEdital.jsx'

export default function CardMateria({ materia, aoMudar, aoRemoverMateria }) {
  const [aberto, setAberto] = useState(true)
  const [novoAssunto, setNovoAssunto] = useState('')
  const [novoSubassunto, setNovoSubassunto] = useState('')

  const progresso = calcularProgressoMateria(materia)

  async function adicionarItem(e) {
    e.preventDefault()
    if (!novoAssunto.trim()) return
    const item = await syllabusApi.criarItem(materia.id, novoAssunto.trim(), novoSubassunto.trim() || null)
    aoMudar({ ...materia, syllabus_items: [...materia.syllabus_items, item] })
    setNovoAssunto('')
    setNovoSubassunto('')
  }

  function aoAtualizarItem(itemAtualizado) {
    aoMudar({
      ...materia,
      syllabus_items: materia.syllabus_items.map((i) => (i.id === itemAtualizado.id ? itemAtualizado : i)),
    })
  }

  async function removerItem(id) {
    await syllabusApi.removerItem(id)
    aoMudar({ ...materia, syllabus_items: materia.syllabus_items.filter((i) => i.id !== id) })
  }

  return (
    <div className="card border-slate-2">
      <button onClick={() => setAberto((a) => !a)} className="flex w-full items-center justify-between text-left">
        <div className="flex items-center gap-3">
          <span className="text-muted transition-transform" style={{ transform: aberto ? 'rotate(90deg)' : 'none' }}>
            ›
          </span>
          <h3 className="font-display font-semibold">{materia.nome}</h3>
          <span className="font-mono text-xs text-muted">{materia.syllabus_items.length} assuntos</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate sm:block">
            <div className="h-full bg-performance-green" style={{ width: `${progresso}%` }} />
          </div>
          <span className="font-mono text-xs text-performance-green">{progresso}%</span>
          <button
            onClick={(e) => {
              e.stopPropagation()
              aoRemoverMateria(materia.id)
            }}
            className="text-xs text-muted hover:text-danger"
          >
            remover matéria
          </button>
        </div>
      </button>

      {aberto && (
        <div className="mt-4 border-t border-slate pt-3">
          {materia.syllabus_items.length === 0 && (
            <p className="py-3 text-center text-sm text-muted">Nenhum assunto cadastrado nesta matéria ainda.</p>
          )}

          {materia.syllabus_items.map((item) => (
            <LinhaItemEdital key={item.id} item={item} aoAtualizar={aoAtualizarItem} aoRemover={removerItem} />
          ))}

          <form onSubmit={adicionarItem} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={novoAssunto}
              onChange={(e) => setNovoAssunto(e.target.value)}
              placeholder="Assunto (ex: Funções)"
              className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:outline-none"
            />
            <input
              value={novoSubassunto}
              onChange={(e) => setNovoSubassunto(e.target.value)}
              placeholder="Subassunto (opcional)"
              className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted focus:outline-none"
            />
            <button type="submit" className="btn-secondary px-4 py-2 text-sm">
              + Assunto
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
