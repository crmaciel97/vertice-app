import { useEffect } from 'react'

export default function Modal({ titulo, aberto, aoFechar, children }) {
  // Fecha com a tecla Esc e trava o scroll do fundo enquanto o modal está aberto.
  useEffect(() => {
    if (!aberto) return
    const onKey = (e) => e.key === 'Escape' && aoFechar?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [aberto, aoFechar])

  if (!aberto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-obsidian/80 backdrop-blur-sm" onClick={aoFechar} />
      <div
        role="dialog"
        aria-modal="true"
        className="card relative max-h-[85vh] w-full max-w-md animate-fade-up overflow-y-auto border-slate-2 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-offwhite">{titulo}</h2>
          <button
            onClick={aoFechar}
            aria-label="Fechar"
            className="-mr-1 grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg text-muted transition hover:bg-slate/50 hover:text-offwhite"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
