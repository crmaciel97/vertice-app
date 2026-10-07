import { useState } from 'react'
import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

// Pergunta 7: matérias fortes e fracas. A pergunta 8 (horas líquidas atuais, média de
// questões, notas em simulados) é marcada como opcional no documento mestre e fica
// disponível depois em Configurações — não vale travar o onboarding por um dado opcional.
function CampoTags({ label, placeholder, valores, aoMudar }) {
  const [texto, setTexto] = useState('')

  function adicionar(e) {
    e.preventDefault()
    const valor = texto.trim()
    if (!valor) return
    aoMudar([...valores, valor])
    setTexto('')
  }

  function remover(valor) {
    aoMudar(valores.filter((v) => v !== valor))
  }

  return (
    <div>
      <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">{label}</span>
      <div className="flex gap-2">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && adicionar(e)}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-4 py-2.5 text-sm text-offwhite placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-performance-green/40"
        />
        <button type="button" onClick={adicionar} className="btn-secondary px-3 text-sm">
          + Add
        </button>
      </div>
      {valores.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {valores.map((v) => (
            <span key={v} className="flex items-center gap-1.5 rounded-full bg-slate px-3 py-1 text-xs">
              {v}
              <button type="button" onClick={() => remover(v)} className="text-muted hover:text-danger">
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default function EtapaMaterias({ respostas, atualizar, avancar, voltar }) {
  function aoEnviar(e) {
    e.preventDefault()
    avancar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">6 DE 8 · SEUS PONTOS FORTES</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Quais matérias você já domina e quais mais te preocupam?</h1>
      <p className="mt-2 text-sm text-muted">Isso é só um ponto de partida — o Motor Vértice ajusta com dados reais depois.</p>

      <div className="mt-6 space-y-6">
        <CampoTags
          label="Matérias fortes"
          placeholder="Ex: Português, RLM..."
          valores={respostas.materiasFortes}
          aoMudar={(v) => atualizar('materiasFortes', v)}
        />
        <CampoTags
          label="Matérias fracas"
          placeholder="Ex: Direito Tributário..."
          valores={respostas.materiasFracas}
          aoMudar={(v) => atualizar('materiasFracas', v)}
        />
      </div>

      <NavegacaoEtapa voltar={voltar} />
    </form>
  )
}
