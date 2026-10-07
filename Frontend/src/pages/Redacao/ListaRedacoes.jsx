export default function ListaRedacoes({ redacoes, aoSelecionar, aoRemover }) {
  if (redacoes.length === 0) return null

  return (
    <div>
      <p className="eyebrow mb-3">HISTÓRICO DE REDAÇÕES</p>
      <div className="space-y-2">
        {redacoes.map((r) => {
          const nota = r.essay_evaluations?.[0]?.nota_final
          return (
            <button
              key={r.id}
              onClick={() => aoSelecionar(r)}
              className="flex w-full items-center justify-between rounded-lg border border-slate-2 px-4 py-3 text-left transition hover:border-slate-2 hover:bg-slate/30"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-offwhite">{r.essay_prompts?.tema ?? 'Redação sem tema'}</p>
                <p className="text-xs text-muted">{new Date(r.criado_em).toLocaleDateString('pt-BR')}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {r.status === 'avaliando' ? (
                  <span className="font-mono text-xs text-amber">avaliando...</span>
                ) : r.status === 'erro' ? (
                  <span className="font-mono text-xs text-danger">erro</span>
                ) : (
                  <span className="font-mono text-sm text-performance-green">{nota}</span>
                )}
                <span
                  onClick={(e) => {
                    e.stopPropagation()
                    aoRemover(r.id)
                  }}
                  className="text-xs text-muted hover:text-danger"
                >
                  remover
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
