import { useState } from 'react'
import { syllabusApi } from '../../services/syllabusApi.js'

const COLUNAS = [
  { chave: 'teoria_feita', label: 'Teoria' },
  { chave: 'questoes_feitas', label: 'Questões' },
  { chave: 'revisao_feita', label: 'Revisão' },
]

// Uma linha do checklist manual: assunto/subassunto + 3 caixas marcáveis (Teoria,
// Questões, Revisão), igual à planilha de referência. Cada clique salva imediatamente —
// não existe botão "salvar" separado, para não perder o hábito de marcar na hora.
export default function LinhaItemEdital({ item, aoAtualizar, aoRemover }) {
  const [salvando, setSalvando] = useState(false)

  async function alternar(chave) {
    setSalvando(true)
    try {
      const atualizado = await syllabusApi.atualizarItem(item.id, { [toApiField(chave)]: !item[chave] })
      aoAtualizar(atualizado)
    } finally {
      setSalvando(false)
    }
  }

  function toApiField(chave) {
    return { teoria_feita: 'teoriaFeita', questoes_feitas: 'questoesFeitas', revisao_feita: 'revisaoFeita' }[chave]
  }

  const consolidado = item.teoria_feita && item.questoes_feitas && item.revisao_feita

  return (
    <div
      className={`flex flex-col gap-2 border-b border-slate/60 py-2.5 last:border-none sm:flex-row sm:items-center sm:justify-between ${
        salvando ? 'opacity-60' : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className={`text-sm ${consolidado ? 'text-muted line-through decoration-performance-green/50' : 'text-offwhite'}`}>
          {item.assunto}
        </p>
        {item.subassunto && <p className="text-xs text-muted">{item.subassunto}</p>}
      </div>

      <div className="flex items-center gap-3">
        {COLUNAS.map((col) => (
          <label key={col.chave} className="flex items-center gap-1.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={!!item[col.chave]}
              onChange={() => alternar(col.chave)}
              className="h-4 w-4 rounded accent-performance-green"
            />
            {col.label}
          </label>
        ))}
        <button onClick={() => aoRemover(item.id)} className="ml-2 text-xs text-muted hover:text-danger">
          remover
        </button>
      </div>
    </div>
  )
}
