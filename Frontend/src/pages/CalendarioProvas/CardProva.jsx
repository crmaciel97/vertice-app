import { useState } from 'react'
import { examCalendarApi } from '../../services/examCalendarApi.js'

function diasAte(data) {
  const diff = new Date(`${data}T00:00:00`) - new Date(new Date().toDateString())
  return Math.round(diff / (1000 * 60 * 60 * 24))
}

// Situação de prazo de uma tarefa: sem data, atrasada (venceu e não foi concluída),
// para hoje, próxima (≤ 3 dias) ou tranquila. Tarefa concluída nunca "atrasa".
function situacaoPrazo(item) {
  if (!item.prazo) return { chave: 'sem_prazo' }
  const d = diasAte(item.prazo)
  if (item.concluido) return { chave: 'ok', dias: d }
  if (d < 0) return { chave: 'atrasada', dias: d }
  if (d === 0) return { chave: 'hoje', dias: d }
  if (d <= 3) return { chave: 'proxima', dias: d }
  return { chave: 'futura', dias: d }
}

function LinhaItem({ item, aoAlternar, aoDefinirPrazo }) {
  const [editandoData, setEditandoData] = useState(false)
  const s = situacaoPrazo(item)

  const corPrazo =
    s.chave === 'atrasada' ? 'text-danger' : s.chave === 'hoje' ? 'text-danger' : s.chave === 'proxima' ? 'text-amber' : 'text-muted'
  const rotuloPrazo =
    s.chave === 'atrasada'
      ? `atrasada (${Math.abs(s.dias)}d)`
      : s.chave === 'hoje'
        ? 'vence hoje'
        : s.chave === 'proxima'
          ? `em ${s.dias}d`
          : s.chave === 'futura'
            ? new Date(`${item.prazo}T00:00:00`).toLocaleDateString('pt-BR')
            : s.chave === 'ok'
              ? 'feita'
              : null

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label className="flex min-w-0 flex-1 items-center gap-2.5">
        <input
          type="checkbox"
          checked={item.concluido}
          onChange={() => aoAlternar(item)}
          className="h-4 w-4 shrink-0 rounded accent-performance-green"
        />
        <span className={item.concluido ? 'text-muted line-through' : 'text-offwhite'}>{item.descricao}</span>
      </label>

      {editandoData ? (
        <input
          type="date"
          autoFocus
          defaultValue={item.prazo ?? ''}
          onBlur={(e) => {
            aoDefinirPrazo(item, e.target.value || null)
            setEditandoData(false)
          }}
          className="rounded-lg border border-slate-2 bg-obsidian px-2 py-1 text-xs text-offwhite focus:outline-none"
        />
      ) : rotuloPrazo ? (
        <button
          onClick={() => setEditandoData(true)}
          className={`shrink-0 rounded-full border border-slate-2 px-2 py-0.5 font-mono text-[10px] ${corPrazo}`}
          title="Alterar data desta tarefa"
        >
          {rotuloPrazo}
        </button>
      ) : (
        <button
          onClick={() => setEditandoData(true)}
          className="shrink-0 font-mono text-[10px] text-muted hover:text-electric-cyan"
        >
          + data
        </button>
      )}
    </div>
  )
}

export default function CardProva({ prova, aoMudar, aoRemover }) {
  const itens = prova.exam_calendar_checklist_items ?? []
  const concluidos = itens.filter((i) => i.concluido).length
  const dias = diasAte(prova.data_prova)

  // Alertas de tarefa (independentes da data da prova): quantas estão atrasadas e quantas
  // vencem em breve, para o aluno não perder prazo de inscrição/pagamento.
  const atrasadas = itens.filter((i) => situacaoPrazo(i).chave === 'atrasada').length
  const vencendo = itens.filter((i) => ['hoje', 'proxima'].includes(situacaoPrazo(i).chave)).length

  async function alternarItem(item) {
    const atualizado = await examCalendarApi.atualizarItemChecklist(item.id, { concluido: !item.concluido })
    aoMudar({ ...prova, exam_calendar_checklist_items: itens.map((i) => (i.id === item.id ? atualizado : i)) })
  }

  async function definirPrazo(item, prazo) {
    if ((item.prazo ?? null) === (prazo ?? null)) return // nada mudou
    const atualizado = await examCalendarApi.atualizarItemChecklist(item.id, { prazo })
    aoMudar({ ...prova, exam_calendar_checklist_items: itens.map((i) => (i.id === item.id ? atualizado : i)) })
  }

  return (
    <div className="card border-slate-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">{prova.nome_prova}</h3>
          <p className="text-sm text-muted">{[prova.orgao, prova.banca].filter(Boolean).join(' · ') || '—'}</p>
        </div>
        <div className="text-right">
          {dias > 0 ? (
            <p className={`num font-display text-3xl font-bold leading-none ${dias <= 7 ? 'text-danger' : 'text-offwhite'}`}>
              {dias}
              <span className="ml-1 text-sm font-medium text-muted">{dias === 1 ? 'dia' : 'dias'}</span>
            </p>
          ) : (
            <p className="font-display text-lg font-semibold text-muted">{dias === 0 ? 'É hoje' : 'Já passou'}</p>
          )}
          <p className="num mt-1 text-xs text-muted">
            {new Date(`${prova.data_prova}T00:00:00`).toLocaleDateString('pt-BR')}
          </p>
        </div>
      </div>

      {/* Avisos de prazo das tarefas do checklist */}
      {(atrasadas > 0 || vencendo > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {atrasadas > 0 && (
            <span className="rounded-full border border-danger/40 bg-danger/10 px-2.5 py-1 font-mono text-[11px] text-danger">
              {atrasadas} {atrasadas === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}
            </span>
          )}
          {vencendo > 0 && (
            <span className="rounded-full border border-amber/40 bg-amber/10 px-2.5 py-1 font-mono text-[11px] text-amber">
              {vencendo} {vencendo === 1 ? 'vence' : 'vencem'} em breve
            </span>
          )}
        </div>
      )}

      <div className="mt-4 space-y-2.5">
        {itens.map((item) => (
          <LinhaItem key={item.id} item={item} aoAlternar={alternarItem} aoDefinirPrazo={definirPrazo} />
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate pt-3">
        <div className="flex flex-1 items-center gap-3 pr-4">
          <span className="num shrink-0 text-xs text-muted">
            <span className="font-semibold text-offwhite">{concluidos}</span>/{itens.length} feitas
          </span>
          {itens.length > 0 && (
            <span className="barra-progresso max-w-[10rem]" aria-hidden="true">
              <span style={{ width: `${(concluidos / itens.length) * 100}%` }} />
            </span>
          )}
        </div>
        <button onClick={() => aoRemover(prova.id)} className="text-xs text-muted hover:text-danger">
          remover prova
        </button>
      </div>
    </div>
  )
}
