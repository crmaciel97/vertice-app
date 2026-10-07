import { useEffect, useState } from 'react'
import { ritualApi } from '../../services/ritualApi.js'

// Ritual pré-estudo (item 17): checklist configurável marcado antes de começar a
// sessão — organizar ambiente, ver o plano, escolher estratégia, playlist, celular
// de lado. O usuário pode adicionar itens próprios além dos 5 padrão.
export default function RitualPreEstudo({ aoConcluirRitual }) {
  const [itens, setItens] = useState([])
  const [marcados, setMarcados] = useState({})
  const [novoItem, setNovoItem] = useState('')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    ritualApi.listar().then((lista) => {
      setItens(lista)
      setCarregando(false)
    })
  }, [])

  function alternar(id) {
    setMarcados((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  async function adicionarItem(e) {
    e.preventDefault()
    if (!novoItem.trim()) return
    const item = await ritualApi.criar(novoItem.trim())
    setItens((prev) => [...prev, item])
    setNovoItem('')
  }

  const todosMarcados = itens.length > 0 && itens.every((i) => marcados[i.id])

  if (carregando) return null

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">RITUAL PRÉ-ESTUDO</p>
      <h2 className="mt-2 font-display text-xl font-bold">Antes de começar</h2>
      <p className="mt-1 text-sm text-muted">Prepare o ambiente e a cabeça antes de entrar em foco.</p>

      <div className="mt-4 space-y-2">
        {itens.map((item) => (
          <label key={item.id} className="flex items-center gap-2.5 rounded-lg border border-slate-2 px-3 py-2.5 text-sm">
            <input
              type="checkbox"
              checked={!!marcados[item.id]}
              onChange={() => alternar(item.id)}
              className="h-4 w-4 rounded accent-performance-green"
            />
            <span className={marcados[item.id] ? 'text-muted line-through' : 'text-offwhite'}>{item.descricao}</span>
          </label>
        ))}
      </div>

      <form onSubmit={adicionarItem} className="mt-3 flex gap-2">
        <input
          value={novoItem}
          onChange={(e) => setNovoItem(e.target.value)}
          placeholder="Adicionar item ao ritual..."
          className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-xs text-offwhite placeholder:text-muted focus:outline-none"
        />
        <button type="submit" className="btn-secondary px-3 py-2 text-xs">
          + Add
        </button>
      </form>

      <button
        onClick={() => aoConcluirRitual(Object.keys(marcados).filter((id) => marcados[id]))}
        disabled={!todosMarcados}
        className="btn-primary mt-5 w-full disabled:opacity-40"
      >
        {todosMarcados ? 'Pronto, vamos estudar' : `Marque tudo para continuar (${Object.values(marcados).filter(Boolean).length}/${itens.length})`}
      </button>

      <button onClick={() => aoConcluirRitual([])} className="mt-2 w-full text-center text-xs text-muted hover:text-offwhite">
        Pular ritual desta vez
      </button>
    </div>
  )
}
