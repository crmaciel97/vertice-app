export default function Modal({ titulo, aberto, aoFechar, children }) {
  if (!aberto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-obsidian/80 backdrop-blur-sm" onClick={aoFechar} />
      <div className="card relative w-full max-w-md border-slate-2 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{titulo}</h2>
          <button onClick={aoFechar} className="text-muted hover:text-offwhite">
            ×
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
