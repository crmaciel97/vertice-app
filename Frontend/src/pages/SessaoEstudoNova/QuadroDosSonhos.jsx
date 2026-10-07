import { useEffect, useRef, useState } from 'react'
import { dreamBoardApi } from '../../services/dreamBoardApi.js'

const LAYOUTS = [
  { valor: 'grade', label: 'Grade' },
  { valor: 'colagem', label: 'Colagem' },
  { valor: 'destaque_central', label: 'Destaque central' },
]

// Quadro dos Sonhos (item 17): até 6 fotos escolhidas pelo usuário, num layout à
// escolha, para reforço visual de motivação antes/durante o estudo. O botão de
// adicionar foto aparece SEMPRE (inclusive no modo compacto) — sem ele o usuário não
// tem como cadastrar nenhuma foto (bug reportado).
export default function QuadroDosSonhos({ compacto = false }) {
  const inputRef = useRef(null)
  const [quadro, setQuadro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    dreamBoardApi.obter().then(setQuadro)
  }, [])

  async function mudarLayout(layout) {
    const atualizado = await dreamBoardApi.atualizarLayout(layout)
    setQuadro((q) => ({ ...q, layout: atualizado.layout }))
  }

  async function aoSelecionarFoto(e) {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    setErro('')
    setEnviando(true)
    try {
      const foto = await dreamBoardApi.uploadFoto(arquivo)
      setQuadro((q) => ({ ...q, fotos: [...q.fotos, foto] }))
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
      e.target.value = ''
    }
  }

  async function removerFoto(id) {
    await dreamBoardApi.removerFoto(id)
    setQuadro((q) => ({ ...q, fotos: q.fotos.filter((f) => f.id !== id) }))
  }

  if (!quadro) return null

  const classeGrid =
    quadro.layout === 'destaque_central' ? 'grid-cols-3 [&>*:first-child]:col-span-2 [&>*:first-child]:row-span-2' : 'grid-cols-3'

  return (
    <div className={compacto ? 'card border-slate-2' : 'card border-slate-2'}>
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">QUADRO DOS SONHOS</p>
          {!compacto && <h2 className="mt-1 font-display text-xl font-bold">Sua motivação visual</h2>}
        </div>
        {!compacto && (
          <select
            value={quadro.layout}
            onChange={(e) => mudarLayout(e.target.value)}
            className="rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-xs text-offwhite"
          >
            {LAYOUTS.map((l) => (
              <option key={l.valor} value={l.valor}>
                {l.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className={`mt-3 grid gap-1.5 ${classeGrid}`}>
        {quadro.fotos.map((foto) => (
          <div key={foto.id} className="group relative aspect-square overflow-hidden rounded-lg bg-slate">
            <img src={foto.url} alt={foto.legenda ?? ''} className="h-full w-full object-cover" />
            <button
              onClick={() => removerFoto(foto.id)}
              className="absolute right-1 top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-obsidian/80 text-xs text-danger group-hover:flex"
            >
              ×
            </button>
          </div>
        ))}

        {quadro.fotos.length < 6 && (
          <button
            onClick={() => inputRef.current?.click()}
            disabled={enviando}
            className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-slate-2 text-2xl text-muted hover:text-offwhite"
          >
            {enviando ? '...' : '+'}
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" onChange={aoSelecionarFoto} className="hidden" />
      <p className="mt-2 text-[11px] text-muted">{quadro.fotos.length}/6 fotos</p>
      {erro && <p className="mt-1 text-xs text-danger">{erro}</p>}
    </div>
  )
}
