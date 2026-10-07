import { examCalendarApi } from '../../services/examCalendarApi.js'

function diasAte(data) {
  const diff = new Date(`${data}T00:00:00`) - new Date(new Date().toDateString())
  return Math.round(diff / (1000 * 60 * 60 * 24))
}

export default function CardProva({ prova, aoMudar, aoRemover }) {
  const itens = prova.exam_calendar_checklist_items ?? []
  const concluidos = itens.filter((i) => i.concluido).length
  const dias = diasAte(prova.data_prova)

  async function alternarItem(item) {
    const atualizado = await examCalendarApi.atualizarItemChecklist(item.id, !item.concluido)
    aoMudar({
      ...prova,
      exam_calendar_checklist_items: itens.map((i) => (i.id === item.id ? atualizado : i)),
    })
  }

  return (
    <div className="card border-slate-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">{prova.nome_prova}</h3>
          <p className="text-sm text-muted">{[prova.orgao, prova.banca].filter(Boolean).join(' · ') || '—'}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm text-electric-cyan">
            {new Date(`${prova.data_prova}T00:00:00`).toLocaleDateString('pt-BR')}
          </p>
          <p className={`font-mono text-xs ${dias < 0 ? 'text-muted' : dias <= 7 ? 'text-danger' : 'text-muted'}`}>
            {dias < 0 ? 'já passou' : dias === 0 ? 'é hoje' : `faltam ${dias} dias`}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {itens.map((item) => (
          <label key={item.id} className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={item.concluido}
              onChange={() => alternarItem(item)}
              className="h-4 w-4 rounded accent-performance-green"
            />
            <span className={item.concluido ? 'text-muted line-through' : 'text-offwhite'}>{item.descricao}</span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate pt-3">
        <span className="font-mono text-xs text-muted">
          {concluidos}/{itens.length} concluídos
        </span>
        <button onClick={() => aoRemover(prova.id)} className="text-xs text-muted hover:text-danger">
          remover prova
        </button>
      </div>
    </div>
  )
}
